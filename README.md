# 🥕 VeggieLens — Snap a Vegetable, Get Recipes

**AI Final Project** — Upload a photo of any vegetable, let AI identify it, and get delicious recipes made with it.

Built with **HTML, CSS & JavaScript** — no backend, no server. The AI model runs 100% in the browser.

## ✨ Features

- 📸 Upload a photo (gallery, drag & drop, or camera)
- 🧠 AI image classification with **Teachable Machine + TensorFlow.js**
- 📊 Confidence score + top-3 predictions
- 🍽️ Recipes from a **free recipe API** (Spoonacular / TheMealDB)
- 📋 Full recipe modal — ingredients, instructions, source link
- 🥔 Manual vegetable picker + popular-vegetable quick chips (works even before the model is trained)
- 📱 Fully responsive, modern UI

## 🧰 Technologies

| Part | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (vanilla) |
| AI model | Google Teachable Machine (image classification) |
| AI runtime | TensorFlow.js (`@teachablemachine/image`) |
| Recipes API | **Spoonacular** (free tier, 150 req/day) — or **TheMealDB** (100% free, no key) |
| Hosting | Any static host — GitHub Pages / Vercel / Netlify |

## 🚀 How to run

1. Clone this repo (or just open `index.html` in a browser).
2. For recipes, **nothing is needed** — TheMealDB works with no API key.
3. For the AI photo detection, train the model once (see `model/README.md`) and drop the exported files into the `model/` folder.

```bash
# or serve locally (recommended, so the model loads)
npx serve .
# open http://localhost:3000
```

## 🧠 How it works

```
Photo upload → Teachable Machine model (TF.js, in browser)
            → vegetable name (e.g. "potato")
            → Recipe API search by ingredient
            → recipe cards + full recipe modal
```

## 🔑 Recipe API (optional upgrade)

By default the app uses **TheMealDB** — completely free, no key required.

For richer results, get a free Spoonacular key at https://spoonacular.com/food-api and paste it in `app.js`:

```js
const SPOONACULAR_API_KEY = "YOUR_KEY_HERE";
```

If Spoonacular fails or its quota runs out, the app automatically falls back to TheMealDB.

## 🥦 Vegetables recognized

Potato (Aloo), Tomato (Tamatar), Onion (Pyaaz), Cauliflower (Gobhi),
Okra (Bhindi), Carrot (Gaajar), Capsicum (Shimla Mirch), Brinjal (Baingan)

Add more by training extra classes in Teachable Machine and adding an entry to the `VEGGIES` array in `app.js`.

## 📁 Project structure

```
├── index.html          # UI structure
├── styles.css          # All styling (responsive, modern theme)
├── app.js              # Upload, AI detection, recipe API, modal logic
├── model/
│   ├── README.md       # How to train & export the Teachable Machine model
│   ├── model.json      # (add after training)
│   ├── metadata.json   # (add after training)
│   └── weights.bin     # (add after training)
└── README.md
```

## 👨‍🎓 For the presentation

- **Problem:** People don't know what to cook with the vegetables they have.
- **Solution:** Point the camera at a vegetable → AI names it → recipes appear.
- **AI part:** Supervised image classification — Teachable Machine trains a MobileNet-based model on labelled vegetable photos.
- **Demo tip:** If the model isn't trained yet, use the manual picker / quick chips — recipes still work live.
