package com.gathin.tvhome;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ColorSpace;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * TV-remote friendly wallpaper picker: switch back to the bundled logo, pick a photo from a
 * plugged-in USB pen drive (saved locally so it persists across restarts), or choose solid black.
 */
public final class WallpaperPickerActivity extends Activity {
    static final String CHOICE_LOGO = "logo";
    static final String CHOICE_CUSTOM = "custom";
    static final String CHOICE_NONE = "none";
    static final String CUSTOM_FILE = "custom_wallpaper.jpg";
    private static final int PERMISSION_REQUEST = 91;

    private enum Kind { LOGO, NONE, REFRESH, DRIVE, UP, FOLDER, IMAGE, INFO }

    private static final class Entry {
        final Kind kind;
        final String label;
        final File file;

        Entry(Kind kind, String label, File file) {
            this.kind = kind;
            this.label = label;
            this.file = file;
        }
    }

    private SharedPreferences choices;
    private RecyclerView listView;
    private ImageView previewView;
    private TextView captionView;
    private TextView hintView;
    private final List<Entry> entries = new ArrayList<>();
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final List<File> dirStack = new ArrayList<>();
    private File currentRoot;
    private int previewGen;
    private Bitmap previewBitmap;
    private boolean busy;
    private PickerAdapter adapter;

    @Override
    protected void attachBaseContext(Context base) {
        super.attachBaseContext(LauncherLocale.wrap(base));
    }

    static File customWallpaperFile(Context context) {
        return new File(context.getFilesDir(), CUSTOM_FILE);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_wallpaper_picker);
        choices = getSharedPreferences(Config.SETTINGS_NAME, MODE_PRIVATE);
        listView = findViewById(R.id.pickerList);
        previewView = findViewById(R.id.pickerPreview);
        captionView = findViewById(R.id.pickerCaption);
        hintView = findViewById(R.id.pickerHint);

        listView.setLayoutManager(new LinearLayoutManager(this));
        adapter = new PickerAdapter();
        listView.setAdapter(adapter);

        ensureStoragePermission();
        showRoot();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        worker.shutdownNow();
        if (previewBitmap != null) {
            previewView.setImageDrawable(null);
            previewBitmap.recycle();
            previewBitmap = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (busy) return;
        if (!dirStack.isEmpty()) {
            goUp();
            return;
        }
        super.onBackPressed();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_REQUEST) {
            if (dirStack.isEmpty()) showRoot();
            else showFolder(dirStack.get(dirStack.size() - 1));
        }
    }

    private boolean hasStoragePermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Build.VERSION.SDK_INT <= Build.VERSION_CODES.S_V2) {
            return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private void ensureStoragePermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Build.VERSION.SDK_INT <= Build.VERSION_CODES.S_V2
                && !hasStoragePermission()) {
            requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, PERMISSION_REQUEST);
        }
    }

    private void showRoot() {
        dirStack.clear();
        currentRoot = null;
        entries.clear();
        String active = choices.getString(Config.WALLPAPER_CHOICE_KEY, CHOICE_LOGO);
        String logoLabel = getString(R.string.wallpaper_my_logo)
                + (CHOICE_LOGO.equals(active) || active == null ? "  ✓" : "");
        String noneLabel = getString(R.string.wallpaper_none)
                + (CHOICE_NONE.equals(active) ? "  ✓" : "");
        entries.add(new Entry(Kind.LOGO, logoLabel, null));
        entries.add(new Entry(Kind.NONE, noneLabel, null));
        entries.add(new Entry(Kind.REFRESH, getString(R.string.wallpaper_refresh_usb), null));

        Map<String, File> drives = discoverUsbDrives();
        if (drives.isEmpty()) {
            entries.add(new Entry(Kind.INFO, getString(R.string.wallpaper_no_usb), null));
        } else {
            for (Map.Entry<String, File> d : drives.entrySet()) {
                entries.add(new Entry(Kind.DRIVE, "USB: " + d.getKey(), d.getValue()));
            }
        }

        List<File> localDirs = discoverLocalPhotoDirs();
        for (File dir : localDirs) {
            entries.add(new Entry(Kind.DRIVE, getString(R.string.wallpaper_internal_pictures) + " (" + dir.getName() + ")", dir));
        }

        if (!hasStoragePermission()) {
            entries.add(new Entry(Kind.INFO, getString(R.string.wallpaper_permission_needed), null));
        }

        adapter.notifyDataSetChanged();
        hintView.setText(R.string.wallpaper_picker_hint);
        focusListFirst();
        if (CHOICE_CUSTOM.equals(active) && customWallpaperFile(this).isFile()) {
            loadPreviewFile(customWallpaperFile(this), getString(R.string.wallpaper_custom_label));
        } else if (CHOICE_NONE.equals(active)) {
            clearPreview(getString(R.string.wallpaper_none));
        } else {
            loadPreviewLogo();
        }
    }

    private void showFolder(File dir) {
        entries.clear();
        entries.add(new Entry(Kind.UP, getString(R.string.wallpaper_go_up), null));
        File[] children = dir.listFiles();
        List<File> folders = new ArrayList<>();
        List<File> images = new ArrayList<>();
        if (children != null) {
            for (File f : children) {
                if (f.getName().startsWith(".")) continue;
                if (f.isDirectory() && f.canRead()) folders.add(f);
                else if (f.isFile() && isImageFile(f.getName())) images.add(f);
            }
        }
        Collections.sort(folders, (a, b) -> a.getName().compareToIgnoreCase(b.getName()));
        Collections.sort(images, (a, b) -> a.getName().compareToIgnoreCase(b.getName()));
        for (File f : folders) {
            entries.add(new Entry(Kind.FOLDER, "[Folder] " + f.getName(), f));
        }
        for (File f : images) {
            entries.add(new Entry(Kind.IMAGE, f.getName(), f));
        }
        if (folders.isEmpty() && images.isEmpty()) {
            entries.add(new Entry(Kind.INFO, "No photos or folders found here", null));
        }
        adapter.notifyDataSetChanged();
        hintView.setText(dir.getAbsolutePath());
        focusListFirst();
    }

    private void goUp() {
        if (dirStack.size() <= 1) {
            showRoot();
        } else {
            dirStack.remove(dirStack.size() - 1);
            showFolder(dirStack.get(dirStack.size() - 1));
        }
    }

    private void focusListFirst() {
        listView.post(() -> {
            View first = listView.getChildAt(0);
            if (first != null) first.requestFocus();
            else listView.requestFocus();
        });
    }

    private void onEntryClicked(Entry entry) {
        if (busy) return;
        switch (entry.kind) {
            case LOGO:
                applyChoice(CHOICE_LOGO);
                break;
            case NONE:
                applyChoice(CHOICE_NONE);
                break;
            case REFRESH:
                ensureStoragePermission();
                showRoot();
                break;
            case DRIVE:
                if (!hasStoragePermission()) {
                    ensureStoragePermission();
                    return;
                }
                currentRoot = entry.file;
                dirStack.clear();
                dirStack.add(entry.file);
                showFolder(entry.file);
                break;
            case UP:
                goUp();
                break;
            case FOLDER:
                dirStack.add(entry.file);
                showFolder(entry.file);
                break;
            case IMAGE:
                importAndApplyImage(entry.file);
                break;
            case INFO:
                ensureStoragePermission();
                break;
        }
    }

    private void onEntryFocused(Entry entry) {
        switch (entry.kind) {
            case LOGO:
                loadPreviewLogo();
                break;
            case NONE:
                clearPreview(getString(R.string.wallpaper_none));
                break;
            case IMAGE:
                loadPreviewFile(entry.file, entry.label);
                break;
            default:
                break;
        }
    }

    private void applyChoice(String choice) {
        choices.edit()
                .putString(Config.WALLPAPER_CHOICE_KEY, choice)
                .putLong(Config.SETTINGS_REVISION_KEY, choices.getLong(Config.SETTINGS_REVISION_KEY, 0) + 1)
                .commit();
        setResult(RESULT_OK);
        Toast.makeText(this, R.string.wallpaper_applied, Toast.LENGTH_SHORT).show();
        finish();
    }

    private void importAndApplyImage(File source) {
        busy = true;
        captionView.setText("Saving wallpaper...");
        worker.execute(() -> {
            boolean ok = saveScaledWallpaper(source, customWallpaperFile(this));
            runOnUiThread(() -> {
                busy = false;
                if (!ok) {
                    Toast.makeText(this, R.string.wallpaper_custom_failed, Toast.LENGTH_SHORT).show();
                    captionView.setText(source.getName());
                    return;
                }
                choices.edit()
                        .putString(Config.WALLPAPER_CHOICE_KEY, CHOICE_CUSTOM)
                        .putLong(Config.SETTINGS_REVISION_KEY, choices.getLong(Config.SETTINGS_REVISION_KEY, 0) + 1)
                        .commit();
                setResult(RESULT_OK);
                Toast.makeText(this, R.string.wallpaper_custom_saved, Toast.LENGTH_SHORT).show();
                finish();
            });
        });
    }

    private static boolean saveScaledWallpaper(File source, File dest) {
        Bitmap decoded = null;
        Bitmap scaled = null;
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(source.getPath(), bounds);
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return false;

            int sample = 1;
            while (bounds.outWidth / (sample * 2) >= 1920 && bounds.outHeight / (sample * 2) >= 1080) {
                sample *= 2;
            }
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            opts.inPreferredConfig = Bitmap.Config.ARGB_8888;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                opts.inPreferredColorSpace = ColorSpace.get(ColorSpace.Named.SRGB);
            }
            decoded = BitmapFactory.decodeFile(source.getPath(), opts);
            if (decoded == null) return false;

            int w = decoded.getWidth();
            int h = decoded.getHeight();
            Bitmap toWrite = decoded;
            if (w > 1920 || h > 1080) {
                float ratio = Math.min(1920f / w, 1080f / h);
                int nw = Math.max(1, Math.round(w * ratio));
                int nh = Math.max(1, Math.round(h * ratio));
                scaled = Bitmap.createScaledBitmap(decoded, nw, nh, true);
                toWrite = scaled;
            }
            File tmp = new File(dest.getParentFile(), dest.getName() + ".tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                if (!toWrite.compress(Bitmap.CompressFormat.JPEG, 92, out)) return false;
            }
            if (dest.exists()) dest.delete();
            return tmp.renameTo(dest);
        } catch (Exception | OutOfMemoryError e) {
            return false;
        } finally {
            if (scaled != null && scaled != decoded) scaled.recycle();
            if (decoded != null) decoded.recycle();
        }
    }

    private void clearPreview(String caption) {
        previewGen++;
        previewView.setImageDrawable(null);
        if (previewBitmap != null) {
            previewBitmap.recycle();
            previewBitmap = null;
        }
        captionView.setText(caption);
    }

    private void loadPreviewLogo() {
        int gen = ++previewGen;
        captionView.setText(R.string.wallpaper_my_logo);
        worker.execute(() -> {
            Bitmap bmp = decodeLogoThumbnail(this, 640, 360);
            runOnUiThread(() -> showPreview(gen, bmp, getString(R.string.wallpaper_my_logo)));
        });
    }

    private void loadPreviewFile(File file, String label) {
        int gen = ++previewGen;
        captionView.setText(label);
        worker.execute(() -> {
            Bitmap bmp = decodeFileThumbnail(file, 640, 360);
            runOnUiThread(() -> showPreview(gen, bmp, label));
        });
    }

    private void showPreview(int gen, Bitmap bmp, String label) {
        if (gen != previewGen || isDestroyed()) {
            if (bmp != null) bmp.recycle();
            return;
        }
        Bitmap old = previewBitmap;
        previewBitmap = bmp;
        previewView.setImageBitmap(bmp);
        captionView.setText(label);
        if (old != null && old != bmp) old.recycle();
    }

    private static Bitmap decodeLogoThumbnail(Context context, int maxW, int maxH) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            try (InputStream in = context.getResources().openRawResource(R.raw.default_logo)) {
                BitmapFactory.decodeStream(in, null, bounds);
            }
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sampleForBox(bounds.outWidth, bounds.outHeight, maxW, maxH);
            opts.inPreferredConfig = Bitmap.Config.RGB_565;
            try (InputStream in = context.getResources().openRawResource(R.raw.default_logo)) {
                return BitmapFactory.decodeStream(in, null, opts);
            }
        } catch (Exception | OutOfMemoryError e) {
            return null;
        }
    }

    private static Bitmap decodeFileThumbnail(File file, int maxW, int maxH) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(file.getPath(), bounds);
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null;
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sampleForBox(bounds.outWidth, bounds.outHeight, maxW, maxH);
            opts.inPreferredConfig = Bitmap.Config.RGB_565;
            return BitmapFactory.decodeFile(file.getPath(), opts);
        } catch (Exception | OutOfMemoryError e) {
            return null;
        }
    }

    private static int sampleForBox(int w, int h, int maxW, int maxH) {
        int s = 1;
        while (w / (s * 2) >= maxW && h / (s * 2) >= maxH) s *= 2;
        return s;
    }

    private Map<String, File> discoverUsbDrives() {
        Map<String, File> result = new LinkedHashMap<>();
        StorageManager sm = (StorageManager) getSystemService(STORAGE_SERVICE);
        if (sm != null) {
            for (StorageVolume vol : sm.getStorageVolumes()) {
                if (!vol.isRemovable()) continue;
                if (!Environment.MEDIA_MOUNTED.equals(vol.getState())) continue;
                File dir = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    dir = vol.getDirectory();
                } else {
                    String uuid = vol.getUuid();
                    if (uuid != null) {
                        File candidate = new File("/storage", uuid);
                        if (candidate.isDirectory()) dir = candidate;
                    }
                }
                if (dir != null && dir.isDirectory() && dir.canRead()) {
                    String desc = vol.getDescription(this);
                    if (desc == null || desc.trim().isEmpty()) desc = dir.getName();
                    result.put(desc, dir);
                }
            }
        }
        // Fallback scan of /storage in case a USB stick wasn't flagged removable by StorageManager
        File storageRoot = new File("/storage");
        File[] mounts = storageRoot.listFiles();
        if (mounts != null) {
            for (File m : mounts) {
                String n = m.getName();
                if ("emulated".equals(n) || "self".equals(n)) continue;
                if (m.isDirectory() && m.canRead() && !containsDir(result, m)) {
                    result.put(n, m);
                }
            }
        }
        return result;
    }

    private static boolean containsDir(Map<String, File> map, File target) {
        String path = target.getAbsolutePath();
        for (File f : map.values()) {
            if (path.equals(f.getAbsolutePath())) return true;
        }
        return false;
    }

    private static List<File> discoverLocalPhotoDirs() {
        List<File> dirs = new ArrayList<>();
        for (String type : Arrays.asList(Environment.DIRECTORY_PICTURES, Environment.DIRECTORY_DOWNLOADS)) {
            File d = Environment.getExternalStoragePublicDirectory(type);
            if (d != null && d.isDirectory() && d.canRead()) {
                File[] files = d.listFiles();
                if (files != null && files.length > 0) dirs.add(d);
            }
        }
        return dirs;
    }

    private static boolean isImageFile(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        return lower.endsWith(".jpg") || lower.endsWith(".jpeg")
                || lower.endsWith(".png") || lower.endsWith(".webp") || lower.endsWith(".bmp");
    }

    private final class PickerAdapter extends RecyclerView.Adapter<PickerAdapter.VH> {
        final class VH extends RecyclerView.ViewHolder {
            final TextView row;

            VH(TextView row) {
                super(row);
                this.row = row;
            }
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            TextView tv = (TextView) LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_picker_row, parent, false);
            return new VH(tv);
        }

        @Override
        public void onBindViewHolder(@NonNull VH holder, int position) {
            Entry e = entries.get(position);
            holder.row.setText(e.label);
            holder.row.setOnClickListener(v -> onEntryClicked(e));
            holder.row.setOnFocusChangeListener((v, hasFocus) -> {
                if (hasFocus) onEntryFocused(e);
            });
        }

        @Override
        public int getItemCount() {
            return entries.size();
        }
    }
}
