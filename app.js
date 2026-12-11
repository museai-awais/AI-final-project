/* ============================================================
   VeggieLens — app.js
   Pure HTML/CSS/JavaScript — no frameworks.
   Flow: photo -> Teachable Machine model (TensorFlow.js)
         -> vegetable name -> recipe API -> recipe cards
   Recipe APIs:
     1) Spoonacular (free tier, 150 req/day) — set key below
     2) TheMealDB (100% free, no key) — automatic fallback
   Model: 22 classes trained in Teachable Machine (model/ folder)
   ============================================================ */

// ---------- CONFIG ----------
const SPOONACULAR_API_KEY = ""; // <-- paste your free key here (spoonacular.com/food-api). Empty = TheMealDB is used.
const MODEL_URL = "model/model.json";
const MODEL_METADATA_URL = "model/metadata.json";
// If the AI's best guess is below this confidence, it is NOT shown as a
// result — an error popup is shown instead (no random low-confidence guess).
const MIN_CONFIDENCE = 0.6; // 60%

// ---------- VEGETABLE DATA ----------
// id MUST match the Teachable Machine class label (lowercase, trimmed).
// mealdb = TheMealDB ingredient name (verified live); spoon = Spoonacular query.
const VEGGIES = [
  { id: "potato",       name: "Potato",            urdu: "Aloo · آلو",            emoji: "🥔", mealdb: "potatoes",     spoon: "potato" },
  { id: "bean",         name: "Green Bean",        urdu: "Phali · پھلی",          emoji: "🫘", mealdb: "green beans",  spoon: "green beans" },
  { id: "bitter-gourd", name: "Bitter Gourd",      urdu: "Kareela · کریلا",        emoji: "🥒", mealdb: "bitter gourd", spoon: "bitter gourd" },
  { id: "bottle-gourd", name: "Bottle Gourd",      urdu: "Lauki · لوکی",          emoji: "🍈", mealdb: "bottle gourd", spoon: "bottle gourd" },
  { id: "broccoli",     name: "Broccoli",          urdu: "Broccoli · بروکلی",     emoji: "🥦", mealdb: "broccoli",     spoon: "broccoli" },
  { id: "cabbage",      name: "Cabbage",           urdu: "Band Gobhi · بند گوبھی", emoji: "🥬", mealdb: "cabbage",      spoon: "cabbage" },
  { id: "capsicum",     name: "Capsicum",          urdu: "Shimla Mirch · شملہ مرچ", emoji: "🫑", mealdb: "pepper",     spoon: "bell pepper" },
  { id: "carrot",       name: "Carrot",            urdu: "Gaajar · گاجر",         emoji: "🥕", mealdb: "carrots",      spoon: "carrot" },
  { id: "cauliflower",  name: "Cauliflower",       urdu: "Gobhi · گوبھی",         emoji: "🌸", mealdb: "cauliflower",  spoon: "cauliflower" },
  { id: "radish",       name: "Radish",            urdu: "Mooli · مولی",          emoji: "🍠", mealdb: "radish",       spoon: "radish" },
  { id: "tomato",       name: "Tomato",            urdu: "Tamatar · ٹماٹر",       emoji: "🍅", mealdb: "tomato",       spoon: "tomato" },
  { id: "onion",        name: "Onion",             urdu: "Pyaaz · پیاز",          emoji: "🧅", mealdb: "onion",        spoon: "onion" },
  { id: "beetroot",     name: "Beetroot",          urdu: "Chukandar · چقندر",     emoji: "🫜", mealdb: "beetroot",     spoon: "beetroot" },
  { id: "chilli pepper",name: "Chilli Pepper",     urdu: "Lal Mirch · لال مرچ",   emoji: "🌶️", mealdb: "chilli",      spoon: "chili pepper" },
  { id: "eggplant",     name: "Eggplant",          urdu: "Baingan · بینگن",        emoji: "🍆", mealdb: "aubergine",    spoon: "eggplant" },
  { id: "garlic",       name: "Garlic",            urdu: "Lehsan · لہسن",         emoji: "🧄", mealdb: "garlic",       spoon: "garlic" },
  { id: "ginger",       name: "Ginger",            urdu: "Adrak · ادرک",          emoji: "🫚", mealdb: "ginger",       spoon: "ginger" },
  { id: "soy beans",    name: "Soy Beans",         urdu: "Soya Bean · سویا بین",   emoji: "🫛", mealdb: "soy beans",    spoon: "soy beans" },
  { id: "spinach",      name: "Spinach",           urdu: "Palak · پالک",          emoji: "🌿", mealdb: "spinach",      spoon: "spinach" },
  { id: "turnip",       name: "Turnip",            urdu: "Shaljam · شلجم",        emoji: "🌰", mealdb: "turnip",       spoon: "turnip" },
  { id: "pumpkin",      name: "Pumpkin",           urdu: "Kaddu · کدو",           emoji: "🎃", mealdb: "pumpkin",      spoon: "pumpkin" },
  { id: "ladyfinger",   name: "Ladyfinger (Okra)", urdu: "Bhindi · بھنڈی",        emoji: "🌱", mealdb: "okra",         spoon: "okra" },
];

// ---------- LOCAL RECIPES (built-in fallback) ----------
// TheMealDB has NO recipes for bhindi, gobhi, kareela, lauki, shaljam and
// soy beans, so those used to show "No recipes found". These built-in
// recipes are shown whenever the API returns nothing or fails (even with
// no internet) — so every vegetable always shows recipes.
const LOCAL_RECIPES = {
  "potato": [
    { title: "Aloo Gosht", emoji: "🥔", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Potatoes — 3 medium", "Onion — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions in oil until golden, add ginger garlic paste and mutton, and fry for 5 minutes. Add tomatoes, salt and spices with 2 cups of water; cook until the meat is tender. Add potato chunks and simmer until soft and the gravy thickens. Serve hot with roti or rice." },
    { title: "Aloo Paratha", emoji: "🥔", category: "Breakfast", time: "30 min",
      ingredients: ["Wheat flour — 2 cups", "Potatoes — 3 boiled", "Green chillies — 2 chopped", "Coriander leaves — 2 tbsp", "Red chilli flakes — 1 tsp", "Salt — to taste", "Ghee or oil — for frying"],
      instructions: "Knead a soft dough and rest it for 15 minutes. Mash potatoes with chillies, coriander, salt and chilli flakes. Roll a dough ball, fill with the potato mixture, seal and roll gently into a paratha. Fry on a hot tawa with ghee on both sides until golden spots appear." },
  ],
  "bean": [
    { title: "Phali Aloo Sabzi", emoji: "🫘", category: "Vegetarian", time: "25 min",
      ingredients: ["Green beans — 300g chopped", "Potato — 1 cubed", "Onion — 1 sliced", "Tomato — 1 chopped", "Cumin seeds — 1 tsp", "Red chilli powder — 1/2 tsp", "Turmeric — 1/4 tsp", "Oil — 3 tbsp"],
      instructions: "Heat oil, add cumin and onion, and fry until light golden. Add tomato and spices and cook until the oil separates. Add beans and potato with a splash of water, cover and cook on low heat for 15 minutes until tender." },
    { title: "Green Beans Stir Fry", emoji: "🫘", category: "Side dish", time: "15 min",
      ingredients: ["Green beans — 300g", "Garlic — 4 cloves sliced", "Soy sauce — 1 tbsp", "Sesame seeds — 1 tsp", "Black pepper — 1/2 tsp", "Oil — 2 tbsp", "Salt — to taste"],
      instructions: "Blanch beans in boiling salted water for 3 minutes, then drain. Heat oil, fry garlic until fragrant, add beans and stir fry on high heat for 3-4 minutes. Add soy sauce, pepper and sesame seeds, toss well and serve." },
  ],
  "bitter-gourd": [
    { title: "Kareela Gosht", emoji: "🥒", category: "Main course", time: "50 min",
      ingredients: ["Mutton — 500g", "Bitter gourd — 4 medium", "Onions — 3 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Scrape the kareelay, rub with salt, rest 20 minutes, then rinse and squeeze dry. Fry onions golden, add meat, ginger garlic and spices, and cook until tender. Fry kareelay separately until light brown, add to the meat with tomatoes, and simmer 10 minutes until the oil separates." },
    { title: "Bharay Kareelay (Stuffed)", emoji: "🥒", category: "Vegetarian", time: "40 min",
      ingredients: ["Bitter gourd — 6 small", "Onions — 2 finely chopped", "Raw mango powder — 1 tsp", "Fennel seeds — 1 tsp", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Salt — to taste", "Oil — 4 tbsp"],
      instructions: "Slit kareelay lengthwise, remove seeds, rub with salt and rest 30 minutes, then rinse. Mix onions with all the spices and stuff inside each karela; tie with thread if needed. Shallow fry on low heat, turning occasionally, until soft and browned on all sides." },
  ],
  "bottle-gourd": [
    { title: "Lauki Chana Dal", emoji: "🍈", category: "Vegetarian", time: "35 min",
      ingredients: ["Bottle gourd — 500g cubed", "Chana dal — 1 cup soaked", "Onion — 1 sliced", "Tomato — 1 chopped", "Green chillies — 2", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Fry onion in oil until golden, add tomato and spices and cook into a masala. Add dal with 2 cups of water and cook until half done. Add lauki cubes and simmer until both are soft and the gravy is thick. Garnish with coriander and serve with rice." },
    { title: "Lauki Gosht", emoji: "🍈", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Bottle gourd — 500g cubed", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Coriander powder — 1 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions golden, add meat, ginger garlic paste and spices, and fry well. Add tomatoes and water, cover and cook until the meat is nearly tender. Add lauki and simmer 12-15 minutes until soft. Finish with garam masala and green chillies." },
  ],
  "broccoli": [
    { title: "Broccoli Garlic Stir Fry", emoji: "🥦", category: "Side dish", time: "15 min",
      ingredients: ["Broccoli — 1 head in florets", "Garlic — 5 cloves sliced", "Soy sauce — 1 tbsp", "Chilli flakes — 1/2 tsp", "Lemon juice — 1 tsp", "Oil — 2 tbsp", "Salt — to taste"],
      instructions: "Blanch broccoli for 2 minutes and drain. Heat oil, fry garlic and chilli flakes for a few seconds, add broccoli and stir fry on high heat for 3 minutes. Add soy sauce, salt and lemon juice, toss and serve immediately." },
    { title: "Creamy Broccoli Soup", emoji: "🥦", category: "Soup", time: "25 min",
      ingredients: ["Broccoli — 1 head chopped", "Onion — 1 chopped", "Garlic — 3 cloves", "Milk — 2 cups", "Cream — 1/2 cup", "Butter — 2 tbsp", "Black pepper — 1/2 tsp", "Salt — to taste"],
      instructions: "Melt butter and soften onion and garlic. Add broccoli and 2 cups of water; simmer until tender. Blend until smooth, return to the pot, stir in milk and cream, season with salt and pepper, and heat through without boiling." },
  ],
  "cabbage": [
    { title: "Band Gobhi Aloo", emoji: "🥬", category: "Vegetarian", time: "25 min",
      ingredients: ["Cabbage — 500g shredded", "Potatoes — 2 cubed", "Onion — 1 sliced", "Green chillies — 2", "Cumin seeds — 1 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Heat oil, add cumin and onion, and fry until light golden. Add potatoes and spices with a splash of water; cover and cook 8 minutes. Add cabbage and chillies, mix, cover and cook on low heat until everything is tender." },
    { title: "Cabbage Chicken Stir Fry", emoji: "🥬", category: "Main course", time: "20 min",
      ingredients: ["Chicken strips — 300g", "Cabbage — 400g shredded", "Carrot — 1 julienned", "Garlic — 4 cloves", "Soy sauce — 2 tbsp", "Black pepper — 1 tsp", "Oil — 3 tbsp", "Salt — to taste"],
      instructions: "Stir fry chicken in hot oil until cooked and lightly browned; set aside. In the same pan fry garlic, cabbage and carrot on high heat for 4-5 minutes so they stay crisp. Return the chicken, add soy sauce, pepper and salt, toss well and serve." },
  ],
  "capsicum": [
    { title: "Shimla Mirch Qeema", emoji: "🫑", category: "Main course", time: "35 min",
      ingredients: ["Beef mince — 500g", "Capsicum — 3 chopped", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Garam masala — 1/2 tsp", "Oil — 1/3 cup"],
      instructions: "Fry onions golden, add mince and ginger garlic paste, and cook until the water dries. Add tomatoes and spices and bhunify well. Add capsicum, cover and cook on low heat for 8-10 minutes until just tender. Sprinkle garam masala and serve." },
    { title: "Stuffed Capsicum", emoji: "🫑", category: "Main course", time: "40 min",
      ingredients: ["Capsicum — 4 large", "Cooked rice — 1 cup", "Chicken mince — 250g", "Onion — 1 chopped", "Tomato — 1 chopped", "Mixed spices — 1 tsp", "Cheese — 1/2 cup grated", "Oil — 2 tbsp"],
      instructions: "Cut the tops off the capsicums and remove seeds. Fry onion, mince, tomato and spices until cooked, then mix with rice. Fill the capsicums, top with cheese, and bake or cover-cook on low heat for 20 minutes until soft." },
  ],
  "carrot": [
    { title: "Gaajar Halwa", emoji: "🥕", category: "Dessert", time: "45 min",
      ingredients: ["Carrots — 1 kg grated", "Milk — 1 litre", "Sugar — 1 cup", "Ghee — 4 tbsp", "Cardamom — 4 pods", "Almonds and pistachios — 2 tbsp chopped", "Khoya — 100g (optional)"],
      instructions: "Cook grated carrots in milk on medium heat, stirring often, until all the milk dries. Add ghee and fry for 5 minutes, then add sugar and cardamom and cook until glossy. Mix in khoya and nuts, and serve warm." },
    { title: "Gaajar Matar Sabzi", emoji: "🥕", category: "Vegetarian", time: "25 min",
      ingredients: ["Carrots — 3 diced", "Peas — 1 cup", "Onion — 1 sliced", "Tomato — 1 chopped", "Cumin seeds — 1 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Fry cumin and onion in oil until golden. Add tomato and spices and cook into a masala. Add carrots and peas with a little water, cover and cook on low heat for 15 minutes until tender." },
  ],
  "cauliflower": [
    { title: "Gobhi Aloo", emoji: "🌸", category: "Vegetarian", time: "30 min",
      ingredients: ["Cauliflower — 1 medium in florets", "Potatoes — 2 cubed", "Onion — 1 sliced", "Tomato — 1 chopped", "Ginger — 1 tsp grated", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Fry onion in oil until golden, add ginger, tomato and spices, and cook into a masala. Add potatoes and cauliflower with a splash of water, cover and cook on low heat for 15-18 minutes, stirring gently once or twice, until tender." },
    { title: "Gobhi Gosht", emoji: "🌸", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Cauliflower — 1 medium in florets", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Coriander powder — 1 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions golden, add meat, ginger garlic paste and spices, and fry well. Add tomatoes and water and cook until the meat is tender. Add cauliflower florets and simmer on low heat for 12 minutes until just soft. Garnish with ginger and coriander." },
  ],
  "radish": [
    { title: "Mooli Paratha", emoji: "🍠", category: "Breakfast", time: "30 min",
      ingredients: ["Wheat flour — 2 cups", "Radish — 2 grated", "Green chillies — 2 chopped", "Coriander leaves — 2 tbsp", "Ajwain — 1/2 tsp", "Salt — to taste", "Ghee or oil — for frying"],
      instructions: "Grate mooli, sprinkle salt, rest 10 minutes and squeeze out all the water. Mix with chillies, coriander and ajwain. Fill rolled dough with the mixture, seal, roll gently and fry on a tawa with ghee until golden on both sides." },
    { title: "Mooli Sabzi", emoji: "🍠", category: "Vegetarian", time: "20 min",
      ingredients: ["Radish with leaves — 500g chopped", "Onion — 1 sliced", "Tomato — 1 chopped", "Mustard seeds — 1/2 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 2 tbsp", "Salt — to taste"],
      instructions: "Heat oil, add mustard seeds and onion, and fry until light golden. Add tomato and spices and cook briefly. Add chopped mooli and leaves, cover and cook on low heat for 12 minutes until soft." },
  ],
  "tomato": [
    { title: "Tamatar Gosht", emoji: "🍅", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Tomatoes — 5 chopped", "Onions — 2 sliced", "Ginger garlic paste — 1 tbsp", "Green chillies — 3", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions golden, add meat and ginger garlic paste, and fry for 5 minutes. Add tomatoes, spices and salt; cover and cook until the tomatoes melt into a gravy and the meat is tender. Finish with green chillies and coriander." },
    { title: "Tomato Rice", emoji: "🍅", category: "Main course", time: "30 min",
      ingredients: ["Rice — 2 cups soaked", "Tomatoes — 4 blended", "Onion — 1 sliced", "Garlic — 4 cloves", "Cumin seeds — 1 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp", "Salt — to taste"],
      instructions: "Fry cumin, onion and garlic in oil until golden. Add blended tomatoes and spices and cook until the oil separates. Add rice with 3 cups of water, cover and cook on low heat (dum) for 15 minutes until fluffy." },
  ],
  "onion": [
    { title: "Pyaaz Pakora", emoji: "🧅", category: "Snack", time: "20 min",
      ingredients: ["Onions — 3 thinly sliced", "Gram flour (besan) — 1 cup", "Green chillies — 2 chopped", "Ajwain — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Salt — to taste", "Oil — for deep frying"],
      instructions: "Mix onions with salt and rest 10 minutes so they release water. Add besan, chillies, ajwain and chilli powder with just a splash of water to make a thick coating. Drop spoonfuls into hot oil and fry until crisp and golden. Serve with chutney." },
    { title: "Chicken Do Pyaaza", emoji: "🧅", category: "Main course", time: "40 min",
      ingredients: ["Chicken — 750g", "Onions — 4 sliced", "Yogurt — 1/2 cup", "Ginger garlic paste — 1 tbsp", "Whole spices — 1 tsp", "Red chilli powder — 1 tsp", "Garam masala — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Fry half the onions golden and set aside. In the same oil fry whole spices, chicken and ginger garlic paste until the chicken changes colour. Add yogurt and spices, cover and cook until tender. Add the remaining onions and fried onions, simmer 5 minutes and serve." },
  ],
  "beetroot": [
    { title: "Chukandar Sabzi", emoji: "🫜", category: "Vegetarian", time: "30 min",
      ingredients: ["Beetroot — 3 diced", "Onion — 1 sliced", "Tomato — 1 chopped", "Cumin seeds — 1 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 2 tbsp", "Salt — to taste"],
      instructions: "Fry cumin and onion in oil until light golden. Add tomato and spices and cook into a masala. Add beetroot with 1/2 cup water, cover and cook on low heat for 20 minutes until tender." },
    { title: "Beetroot Raita", emoji: "🫜", category: "Side dish", time: "15 min",
      ingredients: ["Beetroot — 1 boiled and grated", "Yogurt — 1.5 cups", "Roasted cumin powder — 1/2 tsp", "Black salt — 1/2 tsp", "Mint leaves — 1 tbsp chopped", "Salt — to taste"],
      instructions: "Whisk yogurt until smooth. Fold in grated beetroot, cumin, black salt and mint. Chill for 15 minutes and serve with pulao or kebabs." },
  ],
  "chilli pepper": [
    { title: "Hari Mirch Qeema", emoji: "🌶️", category: "Main course", time: "35 min",
      ingredients: ["Beef mince — 500g", "Green chillies — 8 slit", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Turmeric — 1/2 tsp", "Garam masala — 1/2 tsp", "Oil — 1/3 cup"],
      instructions: "Fry onions golden, add mince and ginger garlic paste, and cook until the water dries. Add tomatoes and spices and bhunify well. Add slit green chillies, cover and cook on low heat for 8 minutes. Sprinkle garam masala and serve." },
    { title: "Mirch Pakora", emoji: "🌶️", category: "Snack", time: "20 min",
      ingredients: ["Large green chillies — 8", "Gram flour (besan) — 1 cup", "Tamarind pulp — 2 tbsp", "Chaat masala — 1 tsp", "Red chilli powder — 1/2 tsp", "Salt — to taste", "Oil — for deep frying"],
      instructions: "Slit chillies and remove seeds if you want less heat; fill with tamarind pulp mixed with chaat masala. Make a thick besan batter with salt and chilli powder. Dip each chilli in batter and deep fry until crisp and golden." },
  ],
  "eggplant": [
    { title: "Baingan Bharta", emoji: "🍆", category: "Vegetarian", time: "30 min",
      ingredients: ["Eggplant — 2 large", "Onion — 1 chopped", "Tomatoes — 2 chopped", "Garlic — 4 cloves", "Green chillies — 2", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Roast eggplants over a flame or in the oven until soft and charred; peel and mash. Fry onion and garlic in oil, add tomatoes and spices and cook into a masala. Add mashed baingan and cook 8-10 minutes, mashing as it cooks. Garnish with coriander." },
    { title: "Bagharay Baingan", emoji: "🍆", category: "Vegetarian", time: "35 min",
      ingredients: ["Small eggplants — 8", "Peanuts — 2 tbsp", "Sesame seeds — 1 tbsp", "Tamarind pulp — 2 tbsp", "Onion — 1 sliced", "Curry leaves — 8", "Red chilli powder — 1 tsp", "Oil — 4 tbsp"],
      instructions: "Slit eggplants in a cross, keeping stems on, and shallow fry until soft; set aside. Blend peanuts and sesame with a little water. Fry onion and curry leaves, add the paste, spices and tamarind, and simmer into a sauce. Add eggplants and cook 5 minutes." },
  ],
  "garlic": [
    { title: "Garlic Chicken", emoji: "🧄", category: "Main course", time: "30 min",
      ingredients: ["Chicken — 500g cubed", "Garlic — 10 cloves chopped", "Soy sauce — 2 tbsp", "Cornflour — 1 tbsp", "Black pepper — 1 tsp", "Green onions — 2 chopped", "Oil — 3 tbsp", "Salt — to taste"],
      instructions: "Coat chicken with cornflour, salt and pepper; stir fry in hot oil until golden and cooked. Add garlic and fry 1 minute until fragrant. Add soy sauce and a splash of water, toss until glossy, and garnish with green onions." },
    { title: "Dal Fry with Garlic Tarka", emoji: "🧄", category: "Vegetarian", time: "30 min",
      ingredients: ["Moong dal — 1 cup", "Garlic — 8 cloves sliced", "Tomato — 1 chopped", "Dry red chillies — 3", "Turmeric — 1/2 tsp", "Cumin seeds — 1 tsp", "Ghee — 3 tbsp", "Salt — to taste"],
      instructions: "Boil dal with turmeric, tomato and salt until soft and creamy. In a separate pan heat ghee, add cumin, garlic and dry chillies, and fry until the garlic is golden. Pour the sizzling tarka over the dal and serve with rice." },
  ],
  "ginger": [
    { title: "Adrak Chicken (Ginger Chicken)", emoji: "🫚", category: "Main course", time: "35 min",
      ingredients: ["Chicken — 750g", "Ginger — 3 tbsp julienned", "Tomatoes — 3 chopped", "Green chillies — 3", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Garam masala — 1/2 tsp", "Oil — 1/3 cup"],
      instructions: "Fry chicken in oil with ginger garlic paste until it changes colour. Add tomatoes and spices and cook until the oil separates and chicken is tender. Add julienned ginger and green chillies, cover and simmer 5 minutes. Serve with naan." },
    { title: "Adrak Chai (Ginger Tea)", emoji: "🫚", category: "Drink", time: "10 min",
      ingredients: ["Water — 2 cups", "Milk — 1 cup", "Tea leaves — 2 tsp", "Ginger — 1 inch crushed", "Sugar — to taste", "Cardamom — 2 pods"],
      instructions: "Boil water with crushed ginger and cardamom for 3 minutes. Add tea leaves and simmer 2 minutes. Add milk and sugar, bring to a boil twice, strain and serve hot." },
  ],
  "soy beans": [
    { title: "Soya Bean Curry", emoji: "🫛", category: "Vegetarian", time: "40 min",
      ingredients: ["Soy beans — 1.5 cups soaked overnight", "Onion — 1 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1 tsp", "Garam masala — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Boil soaked soy beans until tender; drain. Fry onion golden, add ginger garlic paste, tomatoes and spices, and cook into a masala. Add beans with 1 cup water and simmer 12-15 minutes. Finish with garam masala and coriander." },
    { title: "Soya Pulao", emoji: "🫛", category: "Main course", time: "35 min",
      ingredients: ["Rice — 2 cups soaked", "Soy beans — 1 cup boiled", "Onion — 1 sliced", "Whole spices — 1 tsp", "Green chillies — 2", "Cumin seeds — 1 tsp", "Oil — 3 tbsp", "Salt — to taste"],
      instructions: "Fry whole spices, cumin and onion in oil until golden. Add boiled soy beans, chillies and salt, and fry 2 minutes. Add rice with 3 cups water, cover and cook on dum for 15 minutes until fluffy." },
  ],
  "spinach": [
    { title: "Palak Paneer", emoji: "🌿", category: "Vegetarian", time: "30 min",
      ingredients: ["Spinach — 500g", "Paneer — 200g cubed", "Onion — 1 chopped", "Tomato — 1 chopped", "Garlic — 4 cloves", "Cream — 2 tbsp", "Garam masala — 1/2 tsp", "Oil — 2 tbsp"],
      instructions: "Blanch spinach for 2 minutes, drain and blend into a puree. Fry onion and garlic, add tomato and spices, and cook into a masala. Add spinach puree and simmer 5 minutes, then add paneer cubes and cream and heat through." },
    { title: "Aloo Palak", emoji: "🌿", category: "Vegetarian", time: "25 min",
      ingredients: ["Spinach — 500g chopped", "Potatoes — 2 cubed", "Onion — 1 sliced", "Garlic — 4 cloves", "Dry red chillies — 2", "Turmeric — 1/2 tsp", "Oil — 3 tbsp", "Salt — to taste"],
      instructions: "Fry garlic and dry chillies in oil, add onion and fry until golden. Add potatoes and turmeric with a splash of water; cover and cook 8 minutes. Add spinach and cook uncovered until the water dries and potatoes are tender." },
  ],
  "turnip": [
    { title: "Shaljam Gosht", emoji: "🌰", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Turnips — 4 peeled and cubed", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions golden, add meat, ginger garlic paste and spices, and fry well. Add tomatoes and water and cook until the meat is nearly tender. Add turnip cubes and simmer 15 minutes until soft and the gravy thickens." },
    { title: "Shaljam Sabzi", emoji: "🌰", category: "Vegetarian", time: "25 min",
      ingredients: ["Turnips — 500g cubed", "Onion — 1 sliced", "Tomato — 1 chopped", "Mustard seeds — 1/2 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 2 tbsp", "Salt — to taste"],
      instructions: "Heat oil, add mustard seeds and onion, and fry until light golden. Add tomato and spices and cook briefly. Add turnips with a splash of water, cover and cook on low heat for 15 minutes until tender." },
  ],
  "pumpkin": [
    { title: "Kaddu Chana Sabzi", emoji: "🎃", category: "Vegetarian", time: "30 min",
      ingredients: ["Pumpkin — 500g cubed", "Chana dal — 1/2 cup soaked", "Onion — 1 sliced", "Tomato — 1 chopped", "Cumin seeds — 1 tsp", "Turmeric — 1/2 tsp", "Red chilli powder — 1/2 tsp", "Oil — 3 tbsp"],
      instructions: "Fry cumin and onion in oil until golden. Add tomato and spices and cook into a masala. Add dal with 1 cup water and cook until half done, then add pumpkin and simmer until both are soft." },
    { title: "Pumpkin Soup", emoji: "🎃", category: "Soup", time: "25 min",
      ingredients: ["Pumpkin — 500g cubed", "Onion — 1 chopped", "Garlic — 3 cloves", "Milk — 1 cup", "Cream — 2 tbsp", "Butter — 2 tbsp", "Black pepper — 1/2 tsp", "Salt — to taste"],
      instructions: "Melt butter and soften onion and garlic. Add pumpkin and 2 cups water; simmer until very tender. Blend until smooth, stir in milk and cream, season, and heat through. Serve with a swirl of cream." },
  ],
  "ladyfinger": [
    { title: "Bhindi Masala", emoji: "🌱", category: "Vegetarian", time: "25 min",
      ingredients: ["Okra (bhindi) — 500g", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Green chillies — 2", "Turmeric — 1/2 tsp", "Red chilli powder — 1 tsp", "Dry mango powder — 1/2 tsp", "Oil — 4 tbsp"],
      instructions: "Wash bhindi and dry completely, then cut into 1-inch pieces. Fry bhindi in oil on high heat until the stickiness disappears; set aside. Fry onions golden, add tomatoes and spices into a masala, return bhindi and cook 5 minutes. Finish with mango powder." },
    { title: "Bhindi Gosht", emoji: "🌱", category: "Main course", time: "45 min",
      ingredients: ["Mutton — 500g", "Okra (bhindi) — 400g", "Onions — 2 sliced", "Tomatoes — 2 chopped", "Ginger garlic paste — 1 tbsp", "Red chilli powder — 1 tsp", "Turmeric — 1/2 tsp", "Oil — 1/2 cup"],
      instructions: "Fry onions golden, add meat, ginger garlic paste and spices, and cook until tender with tomatoes. Separately fry bhindi pieces in a little oil until the stickiness is gone. Add bhindi to the meat and simmer 8-10 minutes. Serve with roti." },
  ],
};

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const dropZone = $("dropZone"), fileInput = $("fileInput"), cameraInput = $("cameraInput");
const previewImg = $("previewImg"), dropEmpty = $("dropEmpty");
const cameraView = $("cameraView"), cameraPreview = $("cameraPreview");
const detectBtn = $("detectBtn"), resetBtn = $("resetBtn");
const resultEmpty = $("resultEmpty"), resultLoading = $("resultLoading"), resultBody = $("resultBody");
const recipesGrid = $("recipesGrid"), recipesLoading = $("recipesLoading"), recipesEmpty = $("recipesEmpty");

// ---------- STATE ----------
let model = null;          // Teachable Machine model (null = demo mode)
let modelReady = false;
let uploadedImage = null;  // HTMLImageElement of uploaded photo
let currentVeggie = null;
let cameraStream = null;   // live webcam MediaStream (null when camera is off)

// ---------- INIT ----------
init();

async function init() {
  populateManualSelect();
  buildVeggieGrid();
  wireUploadEvents();
  initNavbar();
  initReveal();
  initCounters();
  await loadModel(); // tries model/ folder; falls back to demo mode silently
}

// ---------- UI: NAVBAR / REVEAL / COUNTERS ----------
function initNavbar() {
  const nav = $("navbar");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((el) => observer.observe(el));
}

function initCounters() {
  const counters = document.querySelectorAll(".counter");
  if (!("IntersectionObserver" in window)) {
    counters.forEach((el) => { el.textContent = (el.dataset.prefix || "") + el.dataset.count + (el.dataset.suffix || ""); });
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      observer.unobserve(el);
      const target = +el.dataset.count;
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        el.textContent = prefix + Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach((el) => observer.observe(el));
}

// ---------- ERROR POPUP (in-page, always visible — never a native alert) ----------
function showError(title, message) {
  $("errorTitle").textContent = title;
  $("errorMessage").textContent = message;
  $("errorModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeError() {
  $("errorModal").classList.add("hidden");
  document.body.style.overflow = "";
}
$("errorClose").addEventListener("click", closeError);
$("errorBackdrop").addEventListener("click", closeError);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeError(); closeModal(); } });

// ---------- 1) LOAD TEACHABLE MACHINE MODEL ----------
async function loadModel() {
  try {
    const res = await fetch(MODEL_URL, { method: "HEAD" });
    if (!res.ok) throw new Error("model.json not found");
    model = await tmImage.load(MODEL_URL, MODEL_METADATA_URL);
    modelReady = true;
    console.log("✅ Teachable Machine model loaded. Classes:", model.getTotalClasses());
  } catch (err) {
    modelReady = false;
    $("modelBanner").classList.remove("hidden");
    console.warn("Demo mode — no model in model/ folder yet. See model/README.md");
  }
}

// ---------- 2) UPLOAD / DRAG-DROP / CAMERA ----------
function wireUploadEvents() {
  $("browseBtn").addEventListener("click", (e) => { e.stopPropagation(); fileInput.click(); });
  $("cameraBtn").addEventListener("click", (e) => { e.stopPropagation(); cameraInput.click(); });
  $("liveCamBtn").addEventListener("click", (e) => { e.stopPropagation(); startCamera(); });
  $("captureBtn").addEventListener("click", (e) => { e.stopPropagation(); capturePhoto(); });
  $("stopCamBtn").addEventListener("click", (e) => { e.stopPropagation(); stopCamera(); });
  dropZone.addEventListener("click", (e) => {
    // Don't open the file picker when the camera is open or a button was clicked
    if (e.target.closest("button") || !cameraView.classList.contains("hidden")) return;
    fileInput.click();
  });
  dropZone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));
  cameraInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

  ["dragenter", "dragover"].forEach((ev) =>
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); }));
  ["dragleave", "drop"].forEach((ev) =>
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove("drag-over"); }));
  dropZone.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

  detectBtn.addEventListener("click", runDetection);
  resetBtn.addEventListener("click", resetAll);
  $("getRecipesBtn").addEventListener("click", () => currentVeggie && fetchRecipes(currentVeggie));
  $("manualBtn").addEventListener("click", () => {
    const veg = VEGGIES.find((v) => v.id === $("manualSelect").value);
    if (!veg) return showError("Select a vegetable", "Please select a vegetable first.");
    showResult(veg, 100, []);
    currentVeggie = veg;
    fetchRecipes(veg);
  });
}

// ---------- 2b) LIVE CAMERA (in-browser webcam) ----------
async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return showError("Camera not supported", "Camera is not supported in this browser.\nPlease use Chrome, Edge or Firefox, or upload a photo from the gallery instead.");
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    cameraPreview.srcObject = cameraStream;
    await cameraPreview.play();
    dropEmpty.classList.add("hidden");
    previewImg.classList.add("hidden");
    cameraView.classList.remove("hidden");
    detectBtn.disabled = true;
    resetBtn.disabled = false;
  } catch (err) {
    stopCamera();
    const e = cameraError(err); // show the REAL error, not a generic one
    showError(e.title, e.message);
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  cameraPreview.srcObject = null;
  cameraView.classList.add("hidden");
  if (!previewImg.src) dropEmpty.classList.remove("hidden");
}

function capturePhoto() {
  if (!cameraStream || !cameraPreview.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = cameraPreview.videoWidth;
  canvas.height = cameraPreview.videoHeight;
  canvas.getContext("2d").drawImage(cameraPreview, 0, 0);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  stopCamera();
  previewImg.src = dataUrl;
  previewImg.classList.remove("hidden");
  dropEmpty.classList.add("hidden");
  uploadedImage = new Image();
  uploadedImage.src = dataUrl;
  detectBtn.disabled = false;
  resetBtn.disabled = false;
}

// Real, specific camera error messages (shown in the popup)
function cameraError(err) {
  switch (err && err.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return { title: "Camera permission denied", message: "Click the lock icon in the address bar → Camera → Allow, then reload the page and try again." };
    case "NotFoundError":
    case "OverconstrainedError":
      return { title: "No camera found", message: "No camera was found on this device.\nPlease upload a photo from the gallery instead." };
    case "NotReadableError":
    case "AbortError":
      return { title: "Camera is busy", message: "The camera could not start.\nClose other apps using the camera (Zoom, Teams, etc.) and try again." };
    default:
      return { title: "Camera could not start", message: "Error: " + (err && err.message ? err.message : err) };
  }
}

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) return showError("Not an image", "Please upload an image file (JPG/PNG).");
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    previewImg.classList.remove("hidden");
    dropEmpty.classList.add("hidden");
    uploadedImage = new Image();
    uploadedImage.src = e.target.result;
    detectBtn.disabled = false;
    resetBtn.disabled = false;
    document.getElementById("upload").scrollIntoView({ behavior: "smooth", block: "center" });
  };
  reader.readAsDataURL(file);
}

function resetAll() {
  stopCamera();
  previewImg.src = "";
  previewImg.classList.add("hidden");
  dropEmpty.classList.remove("hidden");
  fileInput.value = ""; cameraInput.value = "";
  detectBtn.disabled = true; resetBtn.disabled = true;
  uploadedImage = null; currentVeggie = null;
  resultBody.classList.add("hidden");
  resultLoading.classList.add("hidden");
  resultEmpty.classList.remove("hidden");
  recipesGrid.innerHTML = "";
  $("recipesTitle").textContent = "🍽️ Recipes";
  $("recipesSub").textContent = "Detect a vegetable above and recipes will appear here.";
}

// ---------- 3) AI DETECTION ----------
async function runDetection() {
  if (!uploadedImage) return;
  resultEmpty.classList.add("hidden");
  resultBody.classList.add("hidden");
  resultLoading.classList.remove("hidden");

  // Demo mode: no trained model yet — ask user to pick manually
  if (!modelReady) {
    resultLoading.classList.add("hidden");
    resultEmpty.classList.remove("hidden");
    showError("AI model is not trained yet", "Train it in Teachable Machine and put the files in the model/ folder (see model/README.md).\nFor now, pick the vegetable manually from the dropdown below.");
    $("manualSelect").focus();
    return;
  }

  try {
    const predictions = await model.predict(uploadedImage);
    const sorted = [...predictions].sort((a, b) => b.probability - a.probability);
    const top = sorted[0];
    const label = top.className.toLowerCase().trim();
    const topPct = Math.round(top.probability * 100);
    // No clear match: show the REAL error in a popup, never a random guess
    if (top.probability < MIN_CONFIDENCE) {
      resultLoading.classList.add("hidden");
      resultEmpty.classList.remove("hidden");
      return showError(
        "AI is not sure about this photo",
        `Best match: ${top.className.trim()} — only ${topPct}% confidence (needs at least ${Math.round(MIN_CONFIDENCE * 100)}%).\nPlease try a clearer, well-lit photo of ONE vegetable, filling most of the frame.`
      );
    }
    const veg = VEGGIES.find((v) => v.id === label)
             || VEGGIES.find((v) => label.includes(v.id));
    resultLoading.classList.add("hidden");
    if (!veg) return showError("Could not recognise", "Sorry, I could not recognise this vegetable. Try a clearer photo.");
    currentVeggie = veg;
    showResult(veg, Math.round(top.probability * 100),
      sorted.slice(0, 3).map((p) => ({ name: p.className.trim(), pct: +(p.probability * 100).toFixed(1) })));
  } catch (err) {
    resultLoading.classList.add("hidden");
    resultEmpty.classList.remove("hidden");
    showError("Detection failed", "Something went wrong while analysing the photo. Please try again with another photo.");
    console.error(err);
  }
}

function showResult(veg, confidence, top3) {
  resultEmpty.classList.add("hidden");
  resultLoading.classList.add("hidden");
  resultBody.classList.remove("hidden");
  $("resultEmoji").textContent = veg.emoji;
  $("resultName").textContent = veg.name;
  $("resultUrdu").textContent = veg.urdu;
  $("confidenceValue").textContent = confidence + "%";
  requestAnimationFrame(() => { $("confidenceFill").style.width = confidence + "%"; });
  $("topPredictions").innerHTML = top3.length
    ? top3.map((p) => `
        <div class="pred-row">
          <span class="pred-name">${escapeHtml(p.name)}</span>
          <span class="pred-bar"><span class="pred-fill" style="display:block;width:${p.pct}%"></span></span>
          <span class="pred-pct">${p.pct}%</span>
        </div>`).join("")
    : "";
}

// ---------- 4) RECIPES FROM FREE API ----------
async function fetchRecipes(veg) {
  $("recipesTitle").textContent = `🍽️ ${veg.emoji} ${veg.name} Recipes`;
  $("recipesSub").textContent = `Fresh ideas to cook with ${veg.name.toLowerCase()} (${veg.urdu}).`;
  recipesGrid.innerHTML = "";
  recipesEmpty.classList.add("hidden");
  recipesLoading.classList.remove("hidden");
  document.getElementById("recipes").scrollIntoView({ behavior: "smooth" });

  let recipes = [];
  try {
    recipes = SPOONACULAR_API_KEY
      ? await fetchFromSpoonacular(veg)
      : await fetchFromMealDB(veg);
  } catch (err) {
    console.error(err);
    // If Spoonacular fails (e.g. quota), fall back to TheMealDB automatically
    if (SPOONACULAR_API_KEY) {
      try { recipes = await fetchFromMealDB(veg); } catch (_) { /* use local recipes below */ }
    }
  }
  // Built-in fallback: TheMealDB has no recipes for bhindi, gobhi, kareela,
  // lauki, shaljam and soy beans — and the API can fail without internet.
  // Local recipes make sure every vegetable always shows recipes.
  if (!recipes.length) {
    recipes = (LOCAL_RECIPES[veg.id] || []).map((r) => ({ image: "", source: "#", area: "Pakistani", ...r }));
  }
  recipesLoading.classList.add("hidden");
  if (!recipes.length) return recipesEmpty.classList.remove("hidden");
  renderRecipes(recipes);
}

// --- Option A: Spoonacular (free tier) ---
async function fetchFromSpoonacular(veg) {
  const url = `https://api.spoonacular.com/recipes/complexSearch?query=${encodeURIComponent(veg.spoon)}&number=6&addRecipeInformation=true&apiKey=${SPOONACULAR_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Spoonacular error: " + res.status);
  const data = await res.json();
  return (data.results || []).map((r) => ({
    title: r.title,
    image: r.image,
    category: r.dishTypes?.[0] || "Main course",
    area: r.cuisines?.[0] || "International",
    time: r.readyInMinutes ? `${r.readyInMinutes} min` : "—",
    ingredients: (r.extendedIngredients || []).map((i) => i.original),
    instructions: r.instructions || r.summary?.replace(/<[^>]*>/g, "") || "See full recipe on the source site.",
    source: r.sourceUrl || r.spoonacularSourceUrl || "#",
  }));
}

// --- Option B: TheMealDB (100% free, no key) ---
async function fetchFromMealDB(veg) {
  const listRes = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(veg.mealdb)}`);
  if (!listRes.ok) throw new Error("TheMealDB error: " + listRes.status);
  const list = await listRes.json();
  let meals = list.meals || [];
  // Fallback: if the ingredient filter finds nothing, try a meal-name search
  if (!meals.length) {
    const sRes = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(veg.mealdb)}`);
    if (sRes.ok) {
      const sData = await sRes.json();
      meals = sData.meals || [];
    }
  }
  meals = meals.slice(0, 6);
  // allSettled: one failed lookup must not kill the other recipes
  const settled = await Promise.allSettled(
    meals.map(async (m) => {
      const r = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${m.idMeal}`);
      if (!r.ok) throw new Error("lookup failed");
      const d = await r.json();
      return d.meals?.[0];
    })
  );
  const details = settled.filter((s) => s.status === "fulfilled" && s.value).map((s) => s.value);
  return details.filter(Boolean).map((m) => ({
    title: m.strMeal,
    image: m.strMealThumb,
    category: m.strCategory || "Main course",
    area: m.strArea || "International",
    time: "—",
    ingredients: collectMealDBIngredients(m),
    instructions: m.strInstructions || "See full recipe on the source site.",
    source: m.strSource || `https://www.themealdb.com/meal/${m.idMeal}`,
  }));
}

function collectMealDBIngredients(meal) {
  const out = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const qty = meal[`strMeasure${i}`];
    if (ing && ing.trim()) out.push(qty && qty.trim() ? `${ing.trim()} — ${qty.trim()}` : ing.trim());
  }
  return out;
}

// ---------- 5) RENDER RECIPES + MODAL ----------
function renderRecipes(recipes) {
  recipesGrid.innerHTML = recipes.map((r, i) => `
    <article class="recipe-card" data-index="${i}" style="animation-delay:${i * 0.08}s">
      ${r.image ? `<img src="${r.image}" alt="${escapeHtml(r.title)}" loading="lazy" />` : `<div class="recipe-placeholder" aria-hidden="true">${r.emoji || "🍽️"}</div>`}
      <div class="recipe-body">
        <h3>${escapeHtml(r.title)}</h3>
        <div class="recipe-tags">
          <span class="tag">${escapeHtml(r.category)}</span>
          <span class="tag amber">${escapeHtml(r.area)}</span>
        </div>
        <p class="recipe-meta">${r.time !== "—" ? `⏱ ${r.time} &nbsp;·&nbsp; ` : ""}🛒 ${r.ingredients.length} ingredients</p>
        <span class="recipe-link">View full recipe →</span>
      </div>
    </article>`).join("");
  recipesGrid.querySelectorAll(".recipe-card").forEach((card) =>
    card.addEventListener("click", () => openModal(recipes[+card.dataset.index])));
}

function openModal(r) {
  const modalImg = $("modalImg");
  if (r.image) { modalImg.src = r.image; modalImg.style.display = ""; }
  else { modalImg.removeAttribute("src"); modalImg.style.display = "none"; }
  $("modalTitle").textContent = r.title;
  $("modalMeta").textContent = `${r.category} · ${r.area}${r.time !== "—" ? ` · ⏱ ${r.time}` : ""}`;
  $("modalIngredients").innerHTML = r.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join("") || "<li>No ingredient list available.</li>";
  $("modalInstructions").textContent = r.instructions;
  const src = $("modalSource");
  src.href = r.source;
  src.style.display = r.source === "#" ? "none" : "inline-flex";
  $("recipeModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  $("recipeModal").classList.add("hidden");
  document.body.style.overflow = "";
}
$("modalClose").addEventListener("click", closeModal);
$("modalBackdrop").addEventListener("click", closeModal);

// ---------- HELPERS ----------
function populateManualSelect() {
  $("manualSelect").innerHTML =
    `<option value="">— Select vegetable —</option>` +
    VEGGIES.map((v) => `<option value="${v.id}">${v.emoji} ${v.name} (${v.urdu})</option>`).join("");
}

function buildVeggieGrid() {
  $("veggieGrid").innerHTML = VEGGIES.map((v) => `
    <button class="veggie-card" data-veg="${v.id}">
      <span class="veggie-emoji" aria-hidden="true">${v.emoji}</span>
      <strong>${v.name}</strong>
      <span>${v.urdu}</span>
    </button>`).join("");
  document.querySelectorAll("#veggieGrid .veggie-card").forEach((card) =>
    card.addEventListener("click", () => selectVeggie(card.dataset.veg)));
}

function selectVeggie(id) {
  const veg = VEGGIES.find((v) => v.id === id);
  if (!veg) return;
  currentVeggie = veg;
  showResult(veg, 100, []);
  fetchRecipes(veg);
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
