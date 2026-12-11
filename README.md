# 🥕 VeggieLens — Snap a Vegetable, Get Recipes

**AI Final Project** — Upload a photo of any vegetable, let AI identify it, and get delicious recipes made with it.

Built with **pure HTML, CSS & JavaScript** — no frameworks, no backend, no server. The AI model runs 100% in the browser. Premium deep-navy + brand-blue design.

## ✨ Features

- 📸 Upload a photo (gallery, drag & drop, or camera)
- 🧠 AI image classification with **Teachable Machine + TensorFlow.js** — **22 vegetables**, trained model included in `model/`
- 📊 Confidence score + top-3 predictions
- 🍽️ Recipes from a **free recipe API** (TheMealDB by default, optional Spoonacular)
- 📋 Full recipe modal — ingredients, instructions, source link
- 🥔 Manual vegetable picker + popular-vegetable quick chips + full 22-vegetable grid
- 📱 Fully responsive premium UI — mobile-first, animated counters, scroll reveal, glassmorphism hero

## 🧰 Technologies

| Part | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (vanilla — no frameworks) |
| AI model | Google Teachable Machine (image classification, 22 classes) |
| AI runtime | TensorFlow.js (`@teachablemachine/image`) |
| Recipes API | **TheMealDB** (100% free, no key) — or **Spoonacular** (free tier, 150 req/day) |
| Hosting | Any static host — GitHub Pages / Vercel / Netlify |

## 🥦 Vegetables recognized (22)

Potato, Green Bean, Bitter Gourd, Bottle Gourd, Broccoli, Cabbage, Capsicum, Carrot, Cauliflower, Radish, Tomato, Onion, Beetroot, Chilli Pepper, Eggplant, Garlic, Ginger, Soy Beans, Spinach, Turnip, Pumpkin, Ladyfinger (Okra)

## 🚀 How to run

1. Clone this repo (or just open `index.html` in a browser).
2. For recipes, **nothing is needed** — TheMealDB works with no API key.
3. The trained model is already in `model/` — photo detection works out of the box.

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

By default the app uses **TheMealDB** — completely free, no key required. A few vegetables (okra, cauliflower, bitter gourd, bottle gourd, soy beans, turnip) have no recipes in TheMealDB, so they show an empty state. Ingredient names are matched to TheMealDB's own list — e.g. potato → "potatoes", carrot → "carrots", brinjal → "aubergine", capsicum → "pepper".

For richer results, get a free Spoonacular key at https://spoonacular.com/food-api and paste it in `app.js`:

```js
const SPOONACULAR_API_KEY = "YOUR_KEY_HERE";
```

If Spoonacular fails or its quota runs out, the app automatically falls back to TheMealDB.

## 📁 Project structure

```
├── index.html          # UI structure (premium single-page design)
├── styles.css          # All styling (navy/blue theme, responsive, animations)
├── app.js              # Upload, AI detection, recipe API, modal logic
├── model/
│   ├── README.md       # How to train & export the Teachable Machine model
│   ├── model.json      # Trained model (22 classes)
│   ├── metadata.json   # Class labels
│   └── weights.bin     # Model weights
└── README.md
```

## 👨‍🎓 For the presentation

- **Problem:** People don't know what to cook with the vegetables they have.
- **Solution:** Point the camera at a vegetable → AI names it → recipes appear.
- **AI part:** Supervised image classification — Teachable Machine trains a MobileNet-based model on labelled vegetable photos (22 classes, ~40 photos per class).
- **Demo tip:** Use a clear, well-lit photo of one vegetable. If detection is unsure, the manual picker and vegetable grid still show recipes live.
