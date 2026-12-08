# Email Image Resizer

A lightweight browser-based tool that resizes JPG/JPEG/PNG images to **2000 × 2667 px** without cropping or distorting the original image.

## Features
- Multiple JPG/JPEG/PNG uploads and drag-and-drop
- Exact 2000 × 2667 output canvas
- `contain` fit: complete source image remains visible
- White, transparent (PNG), or custom canvas background
- JPG or PNG output
- Adjustable JPG quality
- Individual output files and ZIP download
- Client-side processing: images are not uploaded to a server

## Run locally
Requires Node.js (LTS recommended).

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Create a production build
```bash
npm run build
npm run preview
```

## Deploy with GitHub + Vercel
1. Create a new GitHub repository, for example `email-image-resizer`.
2. Extract this project folder and open a terminal inside it.
3. Run:

```bash
git init
git add .
git commit -m "Initial email image resizer"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/email-image-resizer.git
git push -u origin main
```

4. Sign in at https://vercel.com using GitHub.
5. Select **Add New → Project**, then import `email-image-resizer`.
6. Vercel should detect Vite. Confirm:
   - Framework preset: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
7. Select **Deploy**. Vercel will provide a `.vercel.app` URL.
8. Later, push commits to the connected GitHub branch to trigger new deployments automatically.

## Important image behaviour
The tool uses a proportional `contain` fit. It never crops the source image. If the source aspect ratio differs from the target ratio, the unused canvas area is filled with the selected background. The exported canvas is always exactly 2000 × 2667 pixels.

Small source images may be enlarged to fit the target canvas and can look soft. Upscaling cannot create missing detail. For best email results, start with high-resolution source artwork.

## Notes
- The tool does not use a server or external image-processing API.
- JPG does not support transparency. If JPG is selected, transparent areas are rendered white.
- Browser canvas export may strip some source metadata such as EXIF/IPTC metadata. The visible image pixels are what the tool preserves.
