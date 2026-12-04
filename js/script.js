/* =========================================================
   Washoku — традиційні рецепти Японії
   Єдиний файл JavaScript для всіх сторінок сайту
   Автор: Прядко Данило, студент 3 курсу, група 35

   Зміст:
   1. Кнопка «Наверх»
   2. Автоматичний слайдер на головній
   3. Пошук рецептів
   4. Відмітки інгредієнтів і кроків
   5. Перерахунок порцій
   6. Обране (зберігається в localStorage)
   7. Форма відгуку
   ========================================================= */


/* ---------- 1. Кнопка «Наверх» ---------- */
// Створюємо кнопку і додаємо її на кожну сторінку
var topButton = document.createElement("button");
topButton.className = "to-top";
topButton.textContent = "↑";
topButton.title = "Наверх";
document.body.appendChild(topButton);

// Показуємо кнопку, коли сторінку прокрутили нижче 400 пікселів
window.addEventListener("scroll", function () {
  if (window.scrollY > 400) {
    topButton.classList.add("to-top--show");
  } else {
    topButton.classList.remove("to-top--show");
  }
});

// Після кліку плавно повертаємося на початок сторінки
topButton.addEventListener("click", function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
});


/* ---------- 2. Автоматичний слайдер на головній ---------- */
var slides = document.querySelector(".slides");

if (slides) {
  var paused = false; // чи стоїть слайдер на паузі

  // Кожні 5 секунд гортаємо на один слайд вправо
  setInterval(function () {
    if (paused) return;

    var slideWidth = slides.querySelector(".slide").offsetWidth + 20; // 20 — відступ між слайдами
    var end = slides.scrollWidth - slides.clientWidth;               // скільки можна прокрутити

    if (slides.scrollLeft >= end - 5) {
      slides.scrollTo({ left: 0, behavior: "smooth" });              // дійшли до кінця — на початок
    } else {
      slides.scrollBy({ left: slideWidth, behavior: "smooth" });
    }
  }, 5000);

  // Коли користувач наводить мишку або торкається слайдера — пауза
  slides.addEventListener("mouseenter", function () { paused = true; });
  slides.addEventListener("mouseleave", function () { paused = false; });
  slides.addEventListener("touchstart", function () { paused = true; });
}


/* ---------- 3. Пошук рецептів ---------- */
var searchInput = document.querySelector("#search");

if (searchInput) {
  // Беремо картки з усіх категорій (крім блоку «Моє обране»)
  var cards = document.querySelectorAll("section[id]:not(#favorites) .card");
  var sections = document.querySelectorAll("section[id]:not(#favorites)");
  var nothing = document.querySelector("#search-empty");

  // Функція, яка ховає картки, що не підходять під пошук
  function filterRecipes() {
    var text = searchInput.value.toLowerCase().trim();
    var found = 0;

    // Перевіряємо кожну картку: чи є шукане слово в її тексті
    for (var i = 0; i < cards.length; i++) {
      var cardText = cards[i].textContent.toLowerCase();
      if (cardText.indexOf(text) !== -1) {
        cards[i].style.display = "";
        found++;
      } else {
        cards[i].style.display = "none";
      }
    }

    // Ховаємо категорії, в яких не залишилося жодної картки
    for (var j = 0; j < sections.length; j++) {
      var visible = sections[j].querySelectorAll(".card:not([style*='none'])");
      sections[j].style.display = visible.length > 0 ? "" : "none";
    }

    // Якщо нічого не знайшли — показуємо підказку
    nothing.style.display = found === 0 ? "block" : "none";
  }

  searchInput.addEventListener("input", filterRecipes);

  // Якщо пошук прийшов з головної сторінки (адреса ...?q=рамен),
  // беремо слово з адреси і одразу шукаємо
  var params = new URLSearchParams(window.location.search);
  if (params.get("q")) {
    searchInput.value = params.get("q");
    filterRecipes();
  }
}


/* ---------- 4. Відмітки інгредієнтів і кроків ---------- */
// Клік по інгредієнту або кроку закреслює його, повторний клік — знімає
var checkItems = document.querySelectorAll(".ingredients li, .steps li");

for (var k = 0; k < checkItems.length; k++) {
  checkItems[k].classList.add("checkable");
  checkItems[k].addEventListener("click", function () {
    this.classList.toggle("done");
  });
}


/* ---------- 5. Перерахунок порцій ---------- */
var yieldBox = null; // блок «Вихід» у рецепті
var metaBlocks = document.querySelectorAll(".meta div");

for (var m = 0; m < metaBlocks.length; m++) {
  if (metaBlocks[m].querySelector("span").textContent === "Вихід") {
    yieldBox = metaBlocks[m].querySelector("b");
  }
}

// Перетворюємо текст у число: "1,5" → 1.5, "¼" → 0.25
function toNumber(text) {
  if (text === "¼") return 0.25;
  if (text === "½") return 0.5;
  if (text === "¾") return 0.75;
  return parseFloat(text.replace(",", "."));
}

// Округлюємо і гарно записуємо число, щоб не було "187,5 г"
function toText(number) {
  if (number >= 20) {
    number = Math.round(number / 5) * 5;        // великі числа — до 5: 190 г
  } else if (number >= 1) {
    number = Math.round(number * 2) / 2;        // від 1 до 20 — до половинки: 1,5
  } else {
    number = Math.round(number * 4) / 4;        // менше 1 — до чверті: ¼, ½, ¾
    if (number === 0) number = 0.25;
  }
  if (number === 0.25) return "¼";
  if (number === 0.5) return "½";
  if (number === 0.75) return "¾";
  return String(number).replace(".", ",");     // 1.5 → "1,5"
}

// Множимо всі числа в рядку на коефіцієнт
// exact = true — для блоку «Вихід»: рахуємо до цілого числа без округлення до 5
function scaleText(text, factor, exact) {
  return text.replace(/\d+(,\d+)?|¼|½|¾/g, function (found, part, position) {
    var result = toNumber(found) * factor;
    var after = text.substr(position + found.length, 4);   // що стоїть після числа
    if (exact || after === " шт.") {
      return String(Math.max(1, Math.round(result)));        // штуки — тільки цілі: не буває 4,5 яйця
    }
    return toText(result);
  });
}

// Правильне слово після числа: 1 порція, 2 порції, 5 порцій
function portionWord(text) {
  var n = parseInt(text);
  var word = "порцій";
  if (n % 10 === 1 && n % 100 !== 11) word = "порція";
  else if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) word = "порції";
  return text.replace(/порці[їяй]/, word);
}

if (yieldBox) {
  var yieldText = yieldBox.textContent;          // наприклад "4 порції"
  var base = parseInt(yieldText);                // початкова кількість: 4
  var count = base;                              // поточна кількість
  var step = base > 4 ? base / 4 : 1;            // крок: для 24 шт. — по 6, для 4 порцій — по 1

  // Запам'ятовуємо початкові кількості інгредієнтів
  var amounts = document.querySelectorAll(".ingredients li b");
  for (var a = 0; a < amounts.length; a++) {
    amounts[a].dataset.original = amounts[a].textContent;
  }

  // Створюємо панель: «Кількість:  −  4 порції  +»
  var panel = document.createElement("div");
  panel.className = "servings";
  panel.innerHTML =
    '<span>Кількість:</span>' +
    '<button type="button" class="servings__btn" id="minus">−</button>' +
    '<b id="servings-value">' + yieldText + '</b>' +
    '<button type="button" class="servings__btn" id="plus">+</button>';

  // Ставимо панель над списком інгредієнтів
  var ingredientsTitle = document.querySelector(".ingredients h2");
  ingredientsTitle.after(panel);

  // Перераховуємо всі кількості
  function updateServings() {
    var factor = count / base;
    var newYield = portionWord(scaleText(yieldText, factor, true));
    document.querySelector("#servings-value").textContent = newYield;
    yieldBox.textContent = newYield;
    for (var i = 0; i < amounts.length; i++) {
      amounts[i].textContent = scaleText(amounts[i].dataset.original, factor);
    }
  }

  document.querySelector("#minus").addEventListener("click", function () {
    if (count > step) {          // менше одного кроку не можна
      count = count - step;
      updateServings();
    }
  });

  document.querySelector("#plus").addEventListener("click", function () {
    if (count < base * 5) {      // максимум у 5 разів більше
      count = count + step;
      updateServings();
    }
  });
}


/* ---------- 6. Обране (зберігається в localStorage) ---------- */
// localStorage — пам'ять браузера: дані не зникають після закриття сторінки

// Читаємо список обраних рецептів
function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem("washoku-favorites")) || [];
  } catch (error) {
    return [];
  }
}

// Записуємо список обраних рецептів
function saveFavorites(list) {
  try {
    localStorage.setItem("washoku-favorites", JSON.stringify(list));
  } catch (error) {
    // якщо браузер не дозволяє зберігати — просто нічого не робимо
  }
}

// 6.1. Кнопка «В обране» на сторінці рецепта
var recipeTitle = document.querySelector(".recipe-head h1");

if (recipeTitle) {
  // Назва файлу без .html, наприклад "miso" — це id рецепта
  var recipeId = window.location.pathname.split("/").pop().replace(".html", "");

  var heart = document.createElement("button");
  heart.type = "button";
  heart.className = "fav-btn";
  recipeTitle.after(heart);

  // Перевіряємо, чи рецепт уже в обраному, і змінюємо вигляд кнопки
  function showHeart() {
    var inList = false;
    var list = getFavorites();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === recipeId) inList = true;
    }
    heart.textContent = inList ? "♥ В обраному" : "♡ Додати в обране";
    heart.classList.toggle("fav-btn--active", inList);
    return inList;
  }

  heart.addEventListener("click", function () {
    var list = getFavorites();
    if (showHeart()) {
      // прибираємо рецепт зі списку
      list = list.filter(function (item) { return item.id !== recipeId; });
    } else {
      // додаємо рецепт до списку
      list.push({ id: recipeId, title: recipeTitle.textContent });
    }
    saveFavorites(list);
    showHeart();
  });

  showHeart();
}

// 6.2. Блок «Моє обране» на сторінці всіх рецептів
var favSection = document.querySelector("#favorites");

if (favSection) {
  var favList = getFavorites();

  if (favList.length > 0) {
    var html = "";
    for (var f = 0; f < favList.length; f++) {
      html +=
        '<a class="card" href="../recipes/' + favList[f].id + '.html">' +
        '<div class="photo"><img src="../img/' + favList[f].id + '.jpg" alt="' + favList[f].title + '"></div>' +
        '<div class="card__body"><h3>' + favList[f].title + '</h3></div>' +
        '</a>';
    }
    favSection.querySelector(".grid").innerHTML = html;
    favSection.style.display = "block";
  }
}


/* ---------- 7. Форма відгуку ---------- */
// Сервера немає, тому відгук не надсилається: показуємо подяку і очищаємо форму
var feedbackForm = document.getElementById("feedback-form");

if (feedbackForm) {
  feedbackForm.addEventListener("submit", function (event) {
    event.preventDefault(); // не перезавантажувати сторінку
    var name = feedbackForm.querySelector("input[name='name']").value;
    feedbackForm.reset();
    feedbackForm.querySelector(".form__note").textContent =
      "Дякуємо, " + name + "! Ваш відгук прийнято.";
  });
}
