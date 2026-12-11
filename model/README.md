# 🧠 Train the Vegetable Model (Teachable Machine)

The app loads its AI model from this folder. Until the files below exist, the app runs in **demo mode** (manual vegetable picker + recipes still work).

## Steps (10 minutes, free)

1. Go to **https://teachablemachine.withgoogle.com/train/image**
2. Create **8 classes**, one per vegetable:
   - `potato`, `tomato`, `onion`, `cauliflower`, `okra`, `carrot`, `capsicum`, `brinjal`
3. For each class, add **30–50 photos**:
   - Use **Webcam** (hold different vegetables in front of the camera), or
   - **Upload** photos from Google Images / your phone (different angles, backgrounds, lighting)
   - Tip: mix whole + cut vegetables, and different backgrounds — the model gets much more accurate.
4. Click **Train Model** and wait for it to finish.
5. Click **Export Model → Tensorflow.js → Download** (or "Upload to cloud" and copy the link).
6. Unzip and copy these files into this `model/` folder:
   - `model.json`
   - `metadata.json`
   - `weights.bin` (there may be more than one — copy them all)
7. Refresh `index.html` — the yellow "Demo mode" banner disappears and photo detection works.

## Class names must match

The class names in Teachable Machine must match the `id` values in the `VEGGIES` array in `app.js`:
`potato, tomato, onion, cauliflower, okra, carrot, capsicum, brinjal`

## Adding more vegetables

1. Add a class in Teachable Machine and re-export the model.
2. Add an entry to `VEGGIES` in `app.js` (emoji, Urdu name, TheMealDB + Spoonacular ingredient names).
