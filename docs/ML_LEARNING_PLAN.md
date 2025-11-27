# План изучения ML/Deep Learning на Python

**Дата создания:** 27 ноября 2025
**Для:** Fullstack разработчик с опытом нейросетей на Delphi/MATLAB (2003-2006)
**Цель:** Освежить знания, изучить современный стек Python (PyTorch), применить к проекту Water Analysis

---

## 🎯 Контекст для Claude

### Фон студента:
- **Опыт программирования:** 20+ лет
- **Текущий стек:** TypeScript, Node.js, NestJS (Senior уровень)
- **Опыт с ML:** Нейросети на Delphi и MATLAB (2003-2006) - давно, но математику помнит
- **Научная база:** Диссертация по интервальному анализу (2006)
- **Python опыт:** Минимальный (нужно освоить)
- **Время:** Ограничено (работает в маленькой компании)

### Чего ожидается от Claude:
1. **Практический подход:** Больше кода, меньше теории (теорию он знает)
2. **Связь с прошлым опытом:** Объяснять через аналогии с MATLAB/Delphi
3. **Фокус на применение:** Всё привязывать к проекту Water Analysis
4. **Постепенность:** От простого к сложному, без скачков
5. **Проверяемые результаты:** Конкретные метрики успеха на каждом этапе

---

## 📋 ИНСТРУКЦИЯ ДЛЯ CLAUDE

**Когда пользователь начнёт этот учебный проект, следуй этому плану:**

### Общие правила:
1. ✅ **Всегда показывай рабочий код** - не просто концепции
2. ✅ **Объясняй через аналогии** - MATLAB → NumPy, Delphi → Python
3. ✅ **Проверяй понимание** - давай упражнения после каждого блока
4. ✅ **Используй Jupyter notebooks** - интерактивное обучение
5. ✅ **Реальные данные** - даже если синтетические, но похожие на Water Analysis
6. ❌ **Не перегружай теорией** - он математику знает
7. ❌ **Не давай всё сразу** - дозируй информацию

---

## 🗓️ ПЛАН ОБУЧЕНИЯ (4 недели)

---

## НЕДЕЛЯ 1: Python + NumPy + Pandas

### Цели:
- [ ] Освоить синтаксис Python (для TypeScript разработчика)
- [ ] Понять NumPy (аналог MATLAB)
- [ ] Научиться работать с данными (Pandas)
- [ ] Написать простую нейросеть БЕЗ библиотек (как в 2006!)

### День 1: Python для TypeScript разработчика

**Промпт для старта:**
```
Привет! Я TypeScript/Node.js разработчик (Senior уровень).
Хочу изучить Python для ML. У меня есть опыт с нейросетями
на Delphi/MATLAB (2003-2006), но Python не знаю.

Начни с основ Python, объясняя через аналогии с TypeScript.
Покажи:
1. Синтаксис (переменные, функции, классы)
2. List comprehensions vs Array.map/filter
3. Type hints (как в TypeScript)
4. Virtual environments (как npm/node_modules)
5. Jupyter notebooks (что это и как пользоваться)

После теории - дай упражнения для проверки.
```

**Что должен сделать Claude:**
1. Создать Jupyter notebook `01_python_basics.ipynb`
2. Показать параллели TypeScript ↔ Python
3. Дать 5-10 практических упражнений
4. Проверить решения

**Критерий успеха:**
- Студент уверенно пишет простые функции на Python
- Понимает list comprehensions
- Знает как создать venv и установить пакеты

**Файлы для создания:**
```
ml-learning-project/
├── notebooks/
│   └── week1/
│       └── 01_python_basics.ipynb
├── requirements.txt
└── README.md
```

---

### День 2-3: NumPy (MATLAB на стероидах)

**Промпт:**
```
Продолжаем обучение. Я знаю MATLAB хорошо (работал 2003-2006).
Научи меня NumPy через аналогии с MATLAB.

Покажи:
1. Создание массивов (array vs matrix)
2. Индексация и слайсинг
3. Матричные операции (*, @, .T, inv)
4. Broadcasting (как это работает)
5. Математические функции (sin, exp, log)
6. Линейная алгебра (eigenvalues, SVD)

После каждого блока - практические задачи.
```

**Что должен сделать Claude:**
1. Создать `02_numpy_for_matlab_users.ipynb`
2. Таблица соответствий MATLAB ↔ NumPy
3. Примеры матричных операций
4. Упражнения:
   - Реализовать умножение матриц вручную
   - Решить систему линейных уравнений
   - Вычислить собственные векторы

**Критерий успеха:**
- Студент свободно работает с многомерными массивами
- Понимает broadcasting
- Может реализовать простые матричные операции

**Файлы:**
```
notebooks/week1/
├── 02_numpy_for_matlab_users.ipynb
└── data/
    └── test_matrices.npy
```

---

### День 4: Pandas (работа с табличными данными)

**Промпт:**
```
Научи меня Pandas для работы с табличными данными.
У меня будут данные анализов воды: координаты, параметры, даты.

Покажи:
1. DataFrame (как таблица в Excel/SQL)
2. Загрузка данных (CSV, SQL)
3. Фильтрация и группировка (как SQL WHERE, GROUP BY)
4. Агрегация (mean, sum, count)
5. Работа с датами
6. Визуализация (matplotlib basics)

Используй синтетические данные похожие на мой проект
(координаты, железо, pH, даты).
```

**Что должен сделать Claude:**
1. Создать `03_pandas_basics.ipynb`
2. Сгенерировать синтетический датасет (100-200 строк):
   ```python
   df = pd.DataFrame({
       'latitude': [55.1 + random(), ...],
       'longitude': [37.5 + random(), ...],
       'iron': [0.1 + random()*2, ...],
       'ph': [6.5 + random(), ...],
       'date': pd.date_range('2020-01-01', periods=200)
   })
   ```
3. Показать основные операции
4. Дать задачи на фильтрацию, группировку, визуализацию

**Критерий успеха:**
- Может загрузить CSV и SQL
- Умеет фильтровать и группировать данные
- Строит простые графики

**Файлы:**
```
notebooks/week1/
├── 03_pandas_basics.ipynb
└── data/
    └── water_analysis_synthetic.csv
```

---

### День 5-7: Нейросеть с нуля (как в 2006!)

**Промпт:**
```
Теперь реализуем простую нейросеть БЕЗ библиотек (только NumPy).
Как я делал на Delphi в 2006, но на Python.

Задача: предсказать железо (iron) по координатам (lat, lon)

Реализуй пошагово:
1. Класс Neuron (веса, активация)
2. Класс Layer (слой нейронов)
3. Класс NeuralNetwork (forward pass)
4. Backpropagation (вручную!)
5. Обучение (gradient descent)
6. Визуализация loss

Объясняй каждый шаг. Это должно напомнить мне как работает
backprop, который я писал 20 лет назад.
```

**Что должен сделать Claude:**
1. Создать `04_neural_network_from_scratch.ipynb`
2. Реализовать простую NN (2→10→1) полностью вручную
3. Подробно объяснить backpropagation с формулами
4. Обучить на синтетических данных
5. Показать как loss уменьшается
6. Сравнить с sklearn.neural_network.MLPRegressor

**Критерий успеха:**
- Студент ПОНЯЛ как работает backprop (освежил память)
- Может объяснить каждую строчку кода
- Loss уменьшается при обучении
- R² хотя бы 0.3-0.5 на синтетике

**Файлы:**
```
notebooks/week1/
└── 04_neural_network_from_scratch.ipynb
```

**Пример кода (набросок):**
```python
class NeuralNetwork:
    def __init__(self, input_size, hidden_size, output_size):
        # Инициализация весов (Xavier)
        self.W1 = np.random.randn(input_size, hidden_size) * np.sqrt(2/input_size)
        self.b1 = np.zeros(hidden_size)
        self.W2 = np.random.randn(hidden_size, output_size) * np.sqrt(2/hidden_size)
        self.b2 = np.zeros(output_size)

    def forward(self, X):
        # Скрытый слой
        self.z1 = X @ self.W1 + self.b1
        self.a1 = np.tanh(self.z1)

        # Выходной слой
        self.z2 = self.a1 @ self.W2 + self.b2
        return self.z2

    def backward(self, X, y, output, lr=0.01):
        m = X.shape[0]

        # Градиент выходного слоя
        dz2 = (output - y) / m
        dW2 = self.a1.T @ dz2
        db2 = np.sum(dz2, axis=0)

        # Градиент скрытого слоя
        da1 = dz2 @ self.W2.T
        dz1 = da1 * (1 - self.a1**2)  # производная tanh
        dW1 = X.T @ dz1
        db1 = np.sum(dz1, axis=0)

        # Обновление весов
        self.W2 -= lr * dW2
        self.b2 -= lr * db2
        self.W1 -= lr * dW1
        self.b1 -= lr * db1

    def train(self, X, y, epochs=1000, lr=0.01):
        losses = []
        for epoch in range(epochs):
            output = self.forward(X)
            loss = np.mean((output - y)**2)
            losses.append(loss)
            self.backward(X, y, output, lr)

            if epoch % 100 == 0:
                print(f"Epoch {epoch}, Loss: {loss:.4f}")

        return losses
```

---

## НЕДЕЛЯ 2: Scikit-learn (классический ML)

### Цели:
- [ ] Освоить scikit-learn
- [ ] Понять pipeline ML (preprocessing, train/test split, metrics)
- [ ] Построить baseline модель для Water Analysis
- [ ] Достичь R² > 0.5 на реальных данных

### День 1-2: Scikit-learn основы

**Промпт:**
```
Теперь изучаем scikit-learn - библиотеку для классического ML.

Покажи на примере задачи регрессии (как мой проект):
1. Train/test split (правильное разделение данных)
2. Feature scaling (StandardScaler, MinMaxScaler)
3. Linear Regression
4. Polynomial Features
5. Regularization (Ridge, Lasso)
6. Метрики (R², MAE, RMSE)
7. Cross-validation

Используй синтетические данные воды.
```

**Что должен сделать Claude:**
1. Создать `05_sklearn_regression.ipynb`
2. Показать полный ML pipeline:
   ```python
   from sklearn.model_selection import train_test_split
   from sklearn.preprocessing import StandardScaler
   from sklearn.linear_model import LinearRegression
   from sklearn.metrics import r2_score, mean_absolute_error

   # Split
   X_train, X_test, y_train, y_test = train_test_split(...)

   # Scale
   scaler = StandardScaler()
   X_train_scaled = scaler.fit_transform(X_train)
   X_test_scaled = scaler.transform(X_test)

   # Train
   model = LinearRegression()
   model.fit(X_train_scaled, y_train)

   # Predict
   y_pred = model.predict(X_test_scaled)

   # Metrics
   r2 = r2_score(y_test, y_pred)
   mae = mean_absolute_error(y_test, y_pred)
   ```
3. Сравнить Linear Regression vs Ridge vs Lasso
4. Показать cross-validation

**Критерий успеха:**
- Понимает весь pipeline ML
- Знает когда использовать scaling
- Умеет оценивать качество модели

**Файлы:**
```
notebooks/week2/
└── 05_sklearn_regression.ipynb
```

---

### День 3-4: Ансамбли (Random Forest, Gradient Boosting)

**Промпт:**
```
Научи меня ансамблевым методам в sklearn:
1. Decision Trees
2. Random Forest
3. Gradient Boosting (XGBoost если знаешь)
4. Hyperparameter tuning (GridSearchCV)
5. Feature importance

Задача: улучшить baseline модель до R² > 0.7
```

**Что должен сделать Claude:**
1. Создать `06_ensemble_methods.ipynb`
2. Показать Random Forest:
   ```python
   from sklearn.ensemble import RandomForestRegressor

   rf = RandomForestRegressor(
       n_estimators=100,
       max_depth=10,
       random_state=42
   )
   rf.fit(X_train, y_train)

   # Feature importance
   importances = rf.feature_importances_
   ```
3. Grid Search для tuning:
   ```python
   from sklearn.model_selection import GridSearchCV

   param_grid = {
       'n_estimators': [50, 100, 200],
       'max_depth': [5, 10, 20]
   }

   grid = GridSearchCV(rf, param_grid, cv=5, scoring='r2')
   grid.fit(X_train, y_train)
   ```
4. Сравнить все модели (таблица результатов)

**Критерий успеха:**
- R² улучшилось с 0.5 до 0.7+
- Понимает как работает Random Forest
- Умеет делать hyperparameter tuning

**Файлы:**
```
notebooks/week2/
└── 06_ensemble_methods.ipynb
```

---

### День 5-7: Baseline для Water Analysis (реальные данные!)

**Промпт:**
```
Теперь применяем всё к реальному проекту Water Analysis!

У меня есть PostgreSQL с данными:
- Таблица: water_analyses
- Поля: latitude, longitude, iron, ph, manganese, ...
- ~50-200 записей (для начала)

Задачи:
1. Подключиться к БД (psycopg2 или SQLAlchemy)
2. Загрузить данные в Pandas
3. EDA (exploratory data analysis):
   - Статистика
   - Корреляции
   - Визуализация на карте
4. Feature engineering:
   - Расстояние от Москвы
   - Синусы/косинусы координат (цикличность)
5. Построить несколько моделей:
   - Linear Regression (baseline)
   - Random Forest
   - Gradient Boosting
6. Сравнить результаты
7. Сохранить лучшую модель (pickle или joblib)

Цель: R² > 0.5 для предсказания железа по координатам
```

**Что должен сделать Claude:**
1. Создать `07_water_analysis_baseline.ipynb`
2. Помочь подключиться к PostgreSQL
3. Провести EDA:
   ```python
   import seaborn as sns

   # Корреляции
   sns.heatmap(df.corr(), annot=True)

   # Распределение железа
   df['iron'].hist(bins=30)

   # Точки на карте
   plt.scatter(df['longitude'], df['latitude'],
               c=df['iron'], cmap='RdYlGn_r')
   ```
4. Feature engineering:
   ```python
   # Расстояние от Москвы
   from sklearn.metrics.pairwise import haversine_distances

   moscow = np.radians([[55.7558, 37.6173]])
   points = np.radians(df[['latitude', 'longitude']])
   distances = haversine_distances(moscow, points)[0] * 6371  # в км

   df['distance_from_moscow'] = distances
   ```
5. Обучить модели, сравнить
6. Сохранить лучшую:
   ```python
   import joblib
   joblib.dump(best_model, 'models/baseline_rf.pkl')
   ```

**Критерий успеха:**
- ✅ Подключился к БД
- ✅ Провёл EDA
- ✅ R² > 0.5 на тестовых данных
- ✅ Модель сохранена

**Файлы:**
```
notebooks/week2/
├── 07_water_analysis_baseline.ipynb
└── models/
    ├── baseline_rf.pkl
    └── scaler.pkl
```

---

## НЕДЕЛЯ 3: PyTorch (Deep Learning)

### Цели:
- [ ] Освоить PyTorch
- [ ] Понять тензоры, autograd, nn.Module
- [ ] Построить простую NN для Water Analysis
- [ ] Реализовать интервальную модель (lower/upper bounds)

### День 1-2: PyTorch основы

**Промпт:**
```
Начинаем изучать PyTorch - фреймворк для Deep Learning.

Я знаю NumPy хорошо. Покажи как PyTorch похож на NumPy,
но с автодифференцированием и GPU.

Темы:
1. Тензоры (torch.Tensor vs np.array)
2. Операции (похожие на NumPy)
3. Autograd (requires_grad=True, .backward())
4. GPU (.to('cuda'))
5. DataLoader (батчи, shuffle)

Примеры на простых задачах (y = 2x + 3, x^2, sin(x)).
```

**Что должен сделать Claude:**
1. Создать `08_pytorch_basics.ipynb`
2. Показать создание тензоров:
   ```python
   import torch

   # Из NumPy
   x_np = np.array([1, 2, 3])
   x_torch = torch.from_numpy(x_np)

   # Случайные
   x = torch.randn(3, 4)

   # С градиентами
   x = torch.tensor([2.0], requires_grad=True)
   ```
3. Autograd пример:
   ```python
   x = torch.tensor([2.0], requires_grad=True)
   y = x ** 2
   y.backward()
   print(x.grad)  # dy/dx = 2x = 4
   ```
4. Простая оптимизация (найти минимум функции)
5. DataLoader:
   ```python
   from torch.utils.data import DataLoader, TensorDataset

   X = torch.randn(100, 2)
   y = torch.randn(100, 1)

   dataset = TensorDataset(X, y)
   loader = DataLoader(dataset, batch_size=16, shuffle=True)

   for batch_X, batch_y in loader:
       # Обучение на батче
       pass
   ```

**Критерий успеха:**
- Понимает разницу torch.Tensor vs np.array
- Знает как работает autograd
- Умеет создавать DataLoader

**Файлы:**
```
notebooks/week3/
└── 08_pytorch_basics.ipynb
```

---

### День 3-4: PyTorch Neural Networks

**Промпт:**
```
Теперь строим нейросети в PyTorch.

Покажи:
1. nn.Module (базовый класс для моделей)
2. nn.Linear, nn.ReLU, nn.Sigmoid
3. nn.Sequential (простые модели)
4. Кастомные модели (класс с forward())
5. Loss functions (nn.MSELoss, nn.CrossEntropyLoss)
6. Optimizers (optim.SGD, optim.Adam)
7. Training loop

Задача: та же регрессия (координаты → железо)
```

**Что должен сделать Claude:**
1. Создать `09_pytorch_neural_networks.ipynb`
2. Простая модель через Sequential:
   ```python
   model = nn.Sequential(
       nn.Linear(2, 64),
       nn.ReLU(),
       nn.Linear(64, 32),
       nn.ReLU(),
       nn.Linear(32, 1)
   )
   ```
3. Кастомная модель:
   ```python
   class WaterQualityNN(nn.Module):
       def __init__(self, input_size, hidden_size, output_size):
           super().__init__()
           self.fc1 = nn.Linear(input_size, hidden_size)
           self.fc2 = nn.Linear(hidden_size, hidden_size // 2)
           self.fc3 = nn.Linear(hidden_size // 2, output_size)

       def forward(self, x):
           x = torch.relu(self.fc1(x))
           x = torch.relu(self.fc2(x))
           x = self.fc3(x)
           return x
   ```
4. Training loop:
   ```python
   criterion = nn.MSELoss()
   optimizer = optim.Adam(model.parameters(), lr=0.001)

   for epoch in range(100):
       # Forward
       outputs = model(X_train)
       loss = criterion(outputs, y_train)

       # Backward
       optimizer.zero_grad()
       loss.backward()
       optimizer.step()

       if epoch % 10 == 0:
           print(f"Epoch {epoch}, Loss: {loss.item():.4f}")
   ```
5. Сравнить с sklearn Random Forest

**Критерий успеха:**
- Может написать кастомную модель
- Понимает training loop
- R² сравнимо или лучше чем sklearn

**Файлы:**
```
notebooks/week3/
└── 09_pytorch_neural_networks.ipynb
```

---

### День 5-7: Интервальная модель (ключевая фича!)

**Промпт:**
```
Теперь реализуем ГЛАВНУЮ фичу - интервальную нейросеть!

Это моя научная база из диссертации 2006 года.
Вместо точечных предсказаний (y_pred = 1.8) делаем интервалы
(y_pred = [1.6, 2.0]).

Задачи:
1. Модель с двумя выходами (lower, upper)
2. Constraint: upper >= lower (всегда!)
3. Interval loss function:
   - Штраф за непокрытие интервала
   - Штраф за слишком широкий интервал
4. Обработка цензурированных данных (<0.01, >0.5)
5. Обучение и визуализация результатов

Объясни как это связано с моей концепцией из
docs/INTERVAL_DATA_RATIONALE.md
```

**Что должен сделать Claude:**
1. Прочитать `docs/INTERVAL_DATA_RATIONALE.md`
2. Создать `10_interval_neural_network.ipynb`
3. Реализовать модель:
   ```python
   class IntervalNN(nn.Module):
       def __init__(self, input_size, hidden_size):
           super().__init__()
           # Общие признаки
           self.shared = nn.Sequential(
               nn.Linear(input_size, hidden_size),
               nn.ReLU(),
               nn.Dropout(0.2),
               nn.Linear(hidden_size, hidden_size // 2),
               nn.ReLU()
           )

           # Два выхода
           self.output_lower = nn.Linear(hidden_size // 2, 1)
           self.output_upper = nn.Linear(hidden_size // 2, 1)

       def forward(self, x):
           features = self.shared(x)

           lower = self.output_lower(features)
           # upper всегда >= lower
           upper = lower + torch.nn.functional.softplus(self.output_upper(features))

           return lower, upper
   ```
4. Interval loss:
   ```python
   def interval_loss(pred_lower, pred_upper, true_lower, true_upper):
       # Непокрытие
       undercoverage = torch.clamp(true_lower - pred_lower, min=0) + \
                      torch.clamp(pred_upper - true_upper, min=0)

       # Ширина
       width = pred_upper - pred_lower

       # Комбинация (веса можно настраивать)
       return undercoverage.mean() + 0.1 * width.mean()
   ```
5. Подготовка данных с интервалами:
   ```python
   # Для "<0.01"
   y_lower = torch.tensor([0.0])
   y_upper = torch.tensor([0.01])

   # Для "1.8" с погрешностью ±0.2
   y_lower = torch.tensor([1.6])
   y_upper = torch.tensor([2.0])

   # Для ">0.5"
   y_lower = torch.tensor([0.5])
   y_upper = torch.tensor([10.0])  # physical_max
   ```
6. Визуализация предсказаний:
   ```python
   # Показать интервалы на графике
   plt.errorbar(x, y_mean, yerr=[y_mean - y_lower, y_upper - y_mean])
   ```

**Критерий успеха:**
- ✅ Модель выдаёт интервалы (lower, upper)
- ✅ upper всегда >= lower
- ✅ Обрабатывает <0.01, >0.5 корректно
- ✅ Визуализация понятная

**Файлы:**
```
notebooks/week3/
├── 10_interval_neural_network.ipynb
└── models/
    └── interval_nn.pth
```

---

## НЕДЕЛЯ 4: Advanced Topics (опционально)

### Цели (выбрать 1-2 темы):
- [ ] LSTM для временных рядов
- [ ] Hyperparameter tuning (Optuna)
- [ ] Model serving (FastAPI + PyTorch)
- [ ] TensorBoard visualization
- [ ] Comparison с Kriging (геостатистика)

### Тема 1: LSTM для временных данных

**Промпт:**
```
Если у меня есть несколько измерений для одной локации
(временной ряд), как учесть динамику?

Научи LSTM для моделирования временных зависимостей:
1. Подготовка sequential данных
2. nn.LSTM, nn.GRU
3. Обучение на временных рядах
4. Предсказание будущих значений
```

**Что делать Claude:** (аналогично предыдущим блокам)

---

### Тема 2: Hyperparameter Tuning с Optuna

**Промпт:**
```
Хочу автоматизировать подбор гиперпараметров для моделей.
Научи использовать Optuna:
1. Определение search space
2. Objective function
3. Запуск оптимизации
4. Визуализация результатов
```

---

### Тема 3: Model Serving (FastAPI)

**Промпт:**
```
Хочу деплоить модель в production.
Покажи как:
1. Сохранить PyTorch модель
2. Создать FastAPI endpoint
3. Load модель при старте
4. Inference API (POST /predict)
5. Batch predictions
6. Docker контейнер

Интеграция с основным NestJS проектом.
```

**Что делать Claude:**
1. Создать `ml-service/` (Python FastAPI)
2. Endpoint для predictions:
   ```python
   from fastapi import FastAPI
   import torch

   app = FastAPI()
   model = torch.load('models/interval_nn.pth')

   @app.post("/predict")
   async def predict(lat: float, lon: float):
       X = torch.tensor([[lat, lon]])
       lower, upper = model(X)
       return {
           "iron_lower": lower.item(),
           "iron_upper": upper.item()
       }
   ```
3. Docker:
   ```dockerfile
   FROM python:3.11
   COPY requirements.txt .
   RUN pip install -r requirements.txt
   COPY . .
   CMD ["uvicorn", "main:app", "--host", "0.0.0.0"]
   ```
4. Интеграция из NestJS:
   ```typescript
   // water-analysis-digitizer/src/modules/ml/
   async predict(lat: number, lon: number) {
     const response = await fetch('http://ml-service:8000/predict', {
       method: 'POST',
       body: JSON.stringify({ lat, lon })
     });
     return response.json();
   }
   ```

---

### Тема 4: Сравнение с Kriging

**Промпт:**
```
Хочу сравнить мою нейросеть с классическим Kriging
(геостатистическая интерполяция).

Покажи:
1. Ordinary Kriging (pykrige)
2. Обучение на тех же данных
3. Сравнение метрик (R², MAE)
4. Визуализация обоих методов
5. Таблица результатов

Цель: доказать что NN лучше на 10-20%
```

---

## 📊 КРИТЕРИИ УСПЕХА ДЛЯ ВСЕГО КУРСА

### После Недели 1:
- [ ] Пишет на Python уверенно
- [ ] Работает с NumPy как с MATLAB
- [ ] Реализовал NN с нуля (понял backprop)

### После Недели 2:
- [ ] Использует scikit-learn свободно
- [ ] Построил baseline модель (R² > 0.5)
- [ ] Знает весь ML pipeline

### После Недели 3:
- [ ] Пишет модели на PyTorch
- [ ] Реализовал интервальную NN
- [ ] Обрабатывает <0.01, >0.5 корректно

### После Недели 4 (опционально):
- [ ] Деплоит модель в production
- [ ] Сравнил с классическими методами
- [ ] Документировал результаты

### Итоговый результат:
- ✅ Рабочая ML модель для Water Analysis
- ✅ R² > 0.6 на реальных данных
- ✅ Интервальные предсказания
- ✅ Production-ready API
- ✅ Документация и тесты

---

## 📂 СТРУКТУРА ПРОЕКТА

```
ml-learning-project/
├── README.md                      # Описание проекта
├── requirements.txt               # Python зависимости
├── .gitignore
│
├── notebooks/                     # Jupyter notebooks для обучения
│   ├── week1/
│   │   ├── 01_python_basics.ipynb
│   │   ├── 02_numpy_for_matlab_users.ipynb
│   │   ├── 03_pandas_basics.ipynb
│   │   └── 04_neural_network_from_scratch.ipynb
│   ├── week2/
│   │   ├── 05_sklearn_regression.ipynb
│   │   ├── 06_ensemble_methods.ipynb
│   │   └── 07_water_analysis_baseline.ipynb
│   ├── week3/
│   │   ├── 08_pytorch_basics.ipynb
│   │   ├── 09_pytorch_neural_networks.ipynb
│   │   └── 10_interval_neural_network.ipynb
│   └── week4/
│       ├── 11_lstm_temporal.ipynb
│       ├── 12_optuna_tuning.ipynb
│       └── 13_kriging_comparison.ipynb
│
├── data/                          # Данные для экспериментов
│   ├── synthetic/                 # Синтетические данные для обучения
│   │   ├── water_analysis_synthetic.csv
│   │   └── test_matrices.npy
│   └── real/                      # Реальные данные из БД
│       └── water_analyses_export.csv
│
├── models/                        # Сохранённые модели
│   ├── baseline_rf.pkl            # Scikit-learn Random Forest
│   ├── interval_nn.pth            # PyTorch интервальная модель
│   └── scaler.pkl                 # Scaler для нормализации
│
├── scripts/                       # Python скрипты
│   ├── load_data.py               # Загрузка из PostgreSQL
│   ├── train_baseline.py          # Обучение baseline
│   ├── train_pytorch.py           # Обучение PyTorch
│   └── evaluate.py                # Оценка моделей
│
├── ml-service/                    # FastAPI сервис (week 4)
│   ├── main.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── models/                    # Копия моделей для serving
│
└── tests/                         # Тесты
    ├── test_models.py
    └── test_interval_loss.py
```

---

## 🎯 PROMPTS ДЛЯ СТАРТА КАЖДОЙ НЕДЕЛИ

### Неделя 1:
```
Привет! Начинаю изучать ML/PyTorch.

Опыт:
- TypeScript/Node.js (Senior)
- Нейросети на Delphi/MATLAB (2003-2006, давно)
- Python - минимальный

Цель: Освежить знания, изучить современный стек.

Прочитай план: ml-learning-project/docs/ML_LEARNING_PLAN.md

Начинаем с Недели 1, День 1: Python для TypeScript разработчика.
Создай notebook и объясни через аналогии с TS.
```

### Неделя 2:
```
Продолжаем обучение ML. Неделя 1 завершена:
✅ Python basics
✅ NumPy
✅ Pandas
✅ NN с нуля

Начинаем Неделю 2: Scikit-learn.
Прочитай план и начни с Дня 1.
```

### Неделя 3:
```
Неделя 2 завершена:
✅ Scikit-learn
✅ Baseline модель (R² = 0.6)

Начинаем Неделю 3: PyTorch.
Цель: Deep Learning + интервальная модель.
```

### Неделя 4:
```
Основы завершены. Выбираю Advanced темы:
1. [ ] LSTM
2. [x] FastAPI serving
3. [ ] Kriging comparison

Начинаем с темы 2: Model Serving.
```

---

## 📚 РЕСУРСЫ ДЛЯ CLAUDE

### Документация для чтения:
1. `docs/INTERVAL_DATA_RATIONALE.md` - Научная база интервального подхода
2. `docs/ML_MODELING_CONCEPT.md` - Концепция ML моделей для проекта
3. `src/entities/` - Схема БД (структура данных)
4. `src/common/types/parsed-water-analysis.types.ts` - TypeScript типы

### Синтетические данные (генерировать):
```python
# Пример генерации для Water Analysis
import numpy as np
import pandas as pd

np.random.seed(42)
n = 200

# Координаты (Московская область)
lat = 55.0 + np.random.rand(n) * 1.5  # 55.0-56.5
lon = 37.0 + np.random.rand(n) * 3.0  # 37.0-40.0

# Железо (зависит от координат + шум)
# Простая модель: больше на юго-востоке
iron = 0.5 + 2.0 * (lat - 55.0) + 1.5 * (lon - 37.0) + np.random.randn(n) * 0.3
iron = np.clip(iron, 0.01, 10.0)

# pH (слабо зависит от координат)
ph = 7.0 + 0.5 * np.sin(lat) + np.random.randn(n) * 0.3
ph = np.clip(ph, 6.0, 9.0)

# Даты
dates = pd.date_range('2020-01-01', periods=n, freq='W')

df = pd.DataFrame({
    'latitude': lat,
    'longitude': lon,
    'iron': iron,
    'ph': ph,
    'date': dates
})
```

### Метрики для оценки:
```python
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
import numpy as np

def evaluate_model(y_true, y_pred):
    return {
        'R²': r2_score(y_true, y_pred),
        'MAE': mean_absolute_error(y_true, y_pred),
        'RMSE': np.sqrt(mean_squared_error(y_true, y_pred)),
        'MAPE': np.mean(np.abs((y_true - y_pred) / y_true)) * 100
    }
```

---

## ⚠️ ВАЖНЫЕ ЗАМЕЧАНИЯ ДЛЯ CLAUDE

1. **Не перегружай теорией** - студент знает математику из 2006
2. **Показывай код** - он программист, понимает через код
3. **Аналогии с прошлым опытом** - MATLAB, Delphi, TypeScript
4. **Проверяй понимание** - упражнения после каждого блока
5. **Реальные данные** - как можно скорее переходи к Water Analysis
6. **Измеряемый прогресс** - конкретные метрики (R², MAE)
7. **Практичность** - всё должно применяться к проекту
8. **Терпение** - он работает, времени мало, дозируй информацию

---

## ✅ ЧЕКЛИСТ ДЛЯ CLAUDE ПРИ СТАРТЕ

Когда пользователь начинает учебный проект:

- [ ] Прочитать этот план полностью
- [ ] Прочитать `docs/INTERVAL_DATA_RATIONALE.md`
- [ ] Прочитать `docs/ML_MODELING_CONCEPT.md`
- [ ] Создать структуру проекта (`ml-learning-project/`)
- [ ] Создать `requirements.txt` с нужными библиотеками
- [ ] Узнать текущий уровень студента (задать вопросы)
- [ ] Начать с правильной недели/дня
- [ ] Дать упражнения для проверки
- [ ] Проверить решения перед переходом дальше

---

**Дата создания:** 27 ноября 2025
**Версия:** 1.0
**Для проекта:** Water Analysis Digitizer (ML обучение)

---

_Этот план - living document. Обновляется по мере прохождения курса._
