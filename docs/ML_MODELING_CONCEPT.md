# Концепция: Математическое моделирование качества воды

**Дата:** 27 ноября 2025
**Версия:** 1.0
**Автор:** На основе исследований Ляпин Д.С.
**Базис:** Диссертация "Программно-математические средства моделирования системных связей на основе анализа интервальных данных"

---

## 🎯 Цель

Построить предиктивные модели распределения параметров качества воды на основе геопространственных и временных данных из ~21,000 протоколов анализа.

---

## 📊 Исходные данные

### Что у нас есть (после оцифровки):

| Категория | Данные |
|-----------|--------|
| **Геопространственные** | Координаты (lat, lon), территория, тип источника |
| **Временные** | Дата анализа, сезон, год |
| **Параметры воды** | 15-17 показателей (pH, железо, жесткость и т.д.) |
| **Метаданные** | Тип источника (скважина/колодец/центр.), глубина |
| **Объём выборки** | ~21,000 протоколов |
| **Временной охват** | 2015-2025 (~10 лет) |
| **Географический охват** | Московская область + регионы |

### Структура данных для моделирования:

```typescript
interface TrainingDataPoint {
  // INPUT FEATURES (X)
  input: {
    // Геопространственные признаки
    latitude: number;           // 55.123456
    longitude: number;          // 37.654321

    // Опциональные геопризнаки
    territory?: string;         // "Раменское", "Чехов"
    distanceFromMoscow?: number; // км от Москвы

    // Тип источника (one-hot encoding)
    sourceType: {
      isBorehole: boolean;      // Скважина
      isWell: boolean;          // Колодец
      isCentral: boolean;       // Центральное водоснабжение
      isLocal: boolean;         // Местное водоснабжение
    };

    sourceDepth?: number;       // Глубина (если скважина)

    // Временные признаки (для динамических моделей)
    timestamp?: number;         // Unix timestamp
    year?: number;              // 2021
    month?: number;             // 1-12
    season?: number;            // 1-4 (зима, весна, лето, осень)
    dayOfYear?: number;         // 1-365
  };

  // OUTPUT TARGETS (Y)
  output: {
    // 15-17 параметров воды
    temperature: number;        // °C
    ph: number;                 // ед. рН
    iron: number;               // мг/л
    manganese: number;          // мг/л
    hardness: number;           // мг-экв/л
    mineralization: number;     // мг/л
    // ... остальные параметры

    // Опциональные целевые метрики
    isCompliant?: boolean;      // Соответствует СанПиН?
    qualityScore?: number;      // Агрегированный показатель качества (0-100)
  };

  // Метаданные
  metadata: {
    protocolId: string;
    date: string;
    confidence: number;         // Уверенность в данных (0-1)
  };
}
```

---

## 🔬 Направление 1: Статистические (пространственные) модели

### Концепция

**Задача:** Предсказать параметры воды на основе ТОЛЬКО координат (lat, lon) и типа источника

**Математическая постановка:**
```
f: (lat, lon, sourceType, depth?) → (pH, Fe, Mn, ..., параметр_N)

где f - нейросетевая модель аппроксимации
```

### Архитектура модели

#### Вариант 1: Multi-Output Neural Network (МОNN)

```
INPUT LAYER (4-5 признаков)
   ↓
EMBEDDING LAYER (для категориальных признаков)
   ↓
HIDDEN LAYERS (Dense + Dropout)
   - Layer 1: 128 neurons, ReLU, Dropout(0.2)
   - Layer 2: 64 neurons, ReLU, Dropout(0.2)
   - Layer 3: 32 neurons, ReLU
   ↓
OUTPUT LAYER (15-17 выходов)
   - 15-17 neurons (Linear activation)
   - Каждый нейрон = 1 параметр воды
```

**Преимущества:**
- ✅ Единая модель для всех параметров
- ✅ Учитывает корреляции между параметрами
- ✅ Быстрое inference (1 forward pass)

**Недостатки:**
- ⚠️ Сложнее обучить (многозадачность)
- ⚠️ Требует нормализации разных шкал

#### Вариант 2: Ensemble из специализированных моделей

```
Модель_pH: (lat, lon, ...) → pH
Модель_Fe: (lat, lon, ...) → Железо
Модель_Mn: (lat, lon, ...) → Марганец
...
```

**Преимущества:**
- ✅ Специализация под каждый параметр
- ✅ Можно использовать разные архитектуры
- ✅ Легче интерпретировать

**Недостатки:**
- ⚠️ Не учитывает взаимосвязи параметров
- ⚠️ Медленнее inference (N forward pass)

### Обработка геопространственных признаков

#### Координаты → Grid-based представление

```python
# Преобразование координат в пространственные признаки
def create_spatial_features(lat, lon):
    # 1. Базовые координаты
    features = [lat, lon]

    # 2. Расстояние от центра Москвы
    moscow_center = (55.7558, 37.6173)
    distance_from_moscow = haversine(lat, lon, *moscow_center)
    features.append(distance_from_moscow)

    # 3. Синусоидальное кодирование (для периодичности)
    features.append(np.sin(lat * np.pi / 180))
    features.append(np.cos(lat * np.pi / 180))
    features.append(np.sin(lon * np.pi / 180))
    features.append(np.cos(lon * np.pi / 180))

    # 4. Grid ID (разбиение территории на ячейки)
    grid_lat = int((lat - LAT_MIN) / GRID_SIZE)
    grid_lon = int((lon - LON_MIN) / GRID_SIZE)
    features.append(grid_lat)
    features.append(grid_lon)

    return features
```

### Метрики качества модели

```python
metrics = {
    # Регрессионные метрики для каждого параметра
    'mae': mean_absolute_error(y_true, y_pred),
    'rmse': sqrt(mean_squared_error(y_true, y_pred)),
    'r2': r2_score(y_true, y_pred),
    'mape': mean_absolute_percentage_error(y_true, y_pred),

    # Специфичные для задачи
    'compliance_accuracy': accuracy_score(
        y_true > NORM,  # Превышает ли норму
        y_pred > NORM
    ),

    # Пространственная метрика
    'spatial_autocorrelation': morans_i(residuals, coordinates)
}
```

### Интерпретация модели

**SHAP values** для понимания влияния признаков:
```python
import shap

explainer = shap.Explainer(model)
shap_values = explainer(X_test)

# Какие признаки важнее всего для предсказания железа?
shap.plots.waterfall(shap_values[0, iron_index])
```

---

## 📈 Направление 2: Динамические (временные) модели

### Концепция

**Задача:** Предсказать параметры воды с учётом ВРЕМЕНИ (тренды, сезонность, деградация)

**Математическая постановка:**
```
f: (lat, lon, sourceType, time, history?) → (pH, Fe, Mn, ..., параметр_N)

где time - временной признак
     history - предыдущие измерения (опционально)
```

### Типы временной динамики

#### 1. Сезонные колебания

```
Гипотеза: Параметры воды меняются по сезонам

Пример:
- Лето (июнь-август): высокое железо (коррозия)
- Весна (март-май): высокая мутность (паводок)
- Зима (декабрь-февраль): стабильные показатели
```

**Модель с сезонностью:**
```python
def seasonal_features(date):
    month = date.month

    # Циклическое кодирование месяца
    month_sin = np.sin(2 * np.pi * month / 12)
    month_cos = np.cos(2 * np.pi * month / 12)

    # Сезон (one-hot)
    season = (month % 12 + 3) // 3  # 1=зима, 2=весна, 3=лето, 4=осень

    return [month_sin, month_cos, season]
```

#### 2. Долгосрочные тренды

```
Гипотеза: Качество воды ухудшается/улучшается со временем

Примеры:
- Деградация источника (увеличение железа с годами)
- Улучшение после модернизации водоочистки
- Антропогенное влияние (промышленность)
```

**Модель с трендом:**
```python
# Линейный тренд
time_normalized = (year - 2015) / (2025 - 2015)  # 0..1

# Полиномиальный тренд
time_poly = [time_normalized, time_normalized**2, time_normalized**3]
```

#### 3. Временные ряды (для одной локации)

```
Если у нас есть несколько измерений для одной локации:

t=1: [pH=7.2, Fe=0.5, ...]
t=2: [pH=7.1, Fe=0.6, ...]
t=3: [pH=6.9, Fe=0.7, ...]  ← предсказываем

Можно использовать LSTM/GRU для моделирования последовательности
```

### Архитектура динамической модели

#### Вариант 1: Hybrid CNN-LSTM

```
SPATIAL BRANCH (CNN)
   Input: (lat, lon, sourceType) → Embedding
   ↓
   Dense layers → spatial_features (32 dim)

TEMPORAL BRANCH (LSTM)
   Input: (year, month, season, history?) → Sequence
   ↓
   LSTM(64) → temporal_features (64 dim)

CONCATENATE
   [spatial_features, temporal_features] → 96 dim
   ↓
   Dense(128) → ReLU → Dropout(0.2)
   ↓
   Dense(64) → ReLU
   ↓
   Output(15-17) → параметры воды
```

#### Вариант 2: Transformer-based модель

```python
# Внимание к пространственно-временным паттернам
class SpatioTemporalTransformer(nn.Module):
    def __init__(self):
        self.spatial_embedding = nn.Linear(geo_features, 128)
        self.temporal_embedding = nn.Linear(time_features, 128)

        self.transformer = nn.TransformerEncoder(
            nn.TransformerEncoderLayer(d_model=256, nhead=8),
            num_layers=4
        )

        self.output = nn.Linear(256, 15)  # 15 параметров
```

**Преимущества:**
- ✅ Учитывает дальние зависимости
- ✅ Self-attention находит важные паттерны
- ✅ State-of-the-art для sequence modeling

### Обработка временных признаков

```python
def create_temporal_features(date, include_history=False):
    features = []

    # 1. Циклические признаки
    month = date.month
    features.extend([
        np.sin(2 * np.pi * month / 12),
        np.cos(2 * np.pi * month / 12)
    ])

    # 2. Дискретные признаки
    features.append(date.year - 2015)  # Годы с начала наблюдений
    features.append((date.month - 1) // 3)  # Сезон (0-3)

    # 3. День года (для учёта паводков и т.п.)
    day_of_year = date.timetuple().tm_yday
    features.extend([
        np.sin(2 * np.pi * day_of_year / 365),
        np.cos(2 * np.pi * day_of_year / 365)
    ])

    # 4. История (если доступна)
    if include_history:
        # Последние N измерений для этой локации
        # ... загрузка из БД
        pass

    return features
```

---

## 🔀 Гибридный подход: Статика + Динамика

### Ensemble модель

```
УРОВЕНЬ 1: Базовая пространственная модель
   f_static(lat, lon, sourceType) → baseline_predictions

УРОВЕНЬ 2: Временная корректировка
   f_dynamic(baseline, time_features) → temporal_adjustment

ИТОГОВОЕ ПРЕДСКАЗАНИЕ:
   y_pred = baseline_predictions + temporal_adjustment
```

**Преимущества:**
- ✅ Работает даже без истории (fallback на статику)
- ✅ Улучшает точность при наличии временных данных
- ✅ Интерпретируемость (можем разделить вклады)

---

## 📍 Построение карт распределения параметров

### Концепция

**Цель:** Визуализировать пространственное распределение каждого параметра воды

### Технология

#### 1. Grid-based интерполяция

```python
# Разбиваем МО на сетку 100x100
lat_grid = np.linspace(54.5, 56.5, 100)
lon_grid = np.linspace(36.0, 40.0, 100)

# Предсказываем для каждой ячейки
predictions = []
for lat in lat_grid:
    for lon in lon_grid:
        pred = model.predict([[lat, lon, sourceType]])
        predictions.append(pred)

# Визуализация heatmap
plt.contourf(lon_grid, lat_grid, predictions, levels=20, cmap='RdYlGn_r')
```

#### 2. Kriging (геостатистическая интерполяция)

```python
from pykrige.ok import OrdinaryKriging

# Обучаем kriging на реальных точках
OK = OrdinaryKriging(
    lons, lats, iron_values,
    variogram_model='spherical',
    verbose=False, enable_plotting=False
)

# Интерполируем на сетку
z, ss = OK.execute('grid', lon_grid, lat_grid)
```

**Преимущества Kriging:**
- ✅ Геостатистически корректный
- ✅ Даёт оценку неопределённости
- ✅ Учитывает пространственную автокорреляцию

#### 3. Neural Network Gaussian Process

```python
# Байесовский подход с нейросетью
import gpytorch

class NeuralGP(gpytorch.models.ExactGP):
    def __init__(self, train_x, train_y, likelihood):
        super().__init__(train_x, train_y, likelihood)

        # Нейросеть для извлечения признаков
        self.feature_extractor = nn.Sequential(
            nn.Linear(2, 64),
            nn.ReLU(),
            nn.Linear(64, 32)
        )

        # GP ядро
        self.covar_module = gpytorch.kernels.ScaleKernel(
            gpytorch.kernels.RBFKernel()
        )
```

**Преимущества:**
- ✅ Даёт доверительные интервалы
- ✅ Комбинирует силу NN + GP
- ✅ Uncertainty-aware predictions

### Визуализация на картах

```typescript
// Интеграция с React + Leaflet / MapBox
interface WaterQualityMap {
  // Слои для каждого параметра
  layers: {
    pH: HeatmapLayer;
    iron: HeatmapLayer;
    manganese: HeatmapLayer;
    // ...
  };

  // Реальные точки измерений
  points: GeoJSONPoint[];

  // Контуры норм СанПиН
  normContours: {
    safe: Polygon[];      // Зелёная зона
    warning: Polygon[];   // Жёлтая зона
    danger: Polygon[];    // Красная зона
  };

  // Интерактивность
  onPointClick: (protocolId: string) => void;
  onAreaSelect: (bounds: LatLngBounds) => AnalysisStats;
}
```

---

## 🎯 Сценарии использования моделей

### 1. Прогноз качества воды в новой точке

**Вопрос:** "Планируем бурить скважину по координатам (55.123, 37.456), глубина 50м. Какое качество воды ожидать?"

```python
prediction = model.predict({
    'latitude': 55.123,
    'longitude': 37.456,
    'sourceType': 'borehole',
    'depth': 50,
    'month': 6,  # Июнь (если динамическая модель)
    'year': 2025
})

# Вывод:
{
    'pH': 6.8 ± 0.3,
    'iron': 1.2 ± 0.4 мг/л,  ⚠️ Превышает норму (0.3)
    'manganese': 0.05 ± 0.02 мг/л,
    'compliance': False,
    'recommendations': [
        'Высокий риск превышения железа',
        'Рекомендуется система обезжелезивания',
        'Аналогичные скважины в радиусе 2км показывают похожие результаты'
    ]
}
```

### 2. Анализ территории (где лучше/хуже вода?)

```python
# Ранжирование территорий по качеству воды
territories = ['Раменское', 'Чехов', 'Ступино', 'Серпухов']

rankings = []
for territory in territories:
    # Все точки в этой территории
    points = get_territory_points(territory)

    # Средние показатели
    avg_compliance = np.mean([p.isCompliant for p in points])
    avg_iron = np.mean([p.iron for p in points])

    rankings.append({
        'territory': territory,
        'compliance_rate': avg_compliance,
        'avg_iron': avg_iron,
        'quality_score': calculate_score(avg_compliance, avg_iron)
    })

# Сортировка
rankings.sort(key=lambda x: x['quality_score'], reverse=True)
```

### 3. Временной анализ (динамика ухудшения)

```python
# Для конкретной локации
location = "Раменское ТЦ Карусель"
history = get_location_history(location)

# Тренд железа за 5 лет
from scipy.stats import linregress

years = [h.year for h in history]
iron_values = [h.iron for h in history]

slope, intercept, r_value, p_value, std_err = linregress(years, iron_values)

if slope > 0.1:  # Значимый рост
    print(f"⚠️ Железо растёт на {slope:.2f} мг/л в год")
    print(f"Прогноз на 2026: {intercept + slope * 2026:.2f} мг/л")
```

### 4. Поиск аномалий

```python
# Выявление необычных точек
predictions = model.predict(all_locations)
residuals = actual_values - predictions

# Z-score для обнаружения выбросов
z_scores = (residuals - residuals.mean()) / residuals.std()

anomalies = np.where(np.abs(z_scores) > 3)[0]

for idx in anomalies:
    print(f"Аномалия: {locations[idx]}")
    print(f"  Ожидалось: {predictions[idx]:.2f}")
    print(f"  Фактически: {actual_values[idx]:.2f}")
    print(f"  Возможная причина: [требует расследования]")
```

---

## 📊 Оценка требуемых данных

### Текущая ситуация (21,000 протоколов):

| Параметр | Оценка |
|----------|--------|
| **Уникальных координат** | ~400-600 |
| **Временной охват** | 2015-2025 (~10 лет) |
| **Плотность данных** | Средняя (неравномерная) |
| **Качество координат** | Зависит от геокодинга |

### Рекомендации по подготовке данных:

#### 1. Для статических моделей (минимум)

```
✓ Требуется: ≥500 уникальных точек
✓ У нас: ~400-600 ✅
✓ Распределение: желательно равномерное по МО
✓ Качество: >90% успешного геокодинга
```

#### 2. Для динамических моделей (минимум)

```
✓ Требуется: ≥30 временных срезов на локацию
✓ У нас: в среднем 35-50 протоколов/локация ✅
✓ Временной охват: ≥3 года
✓ У нас: 10 лет ✅✅
```

### Data Augmentation (при необходимости):

```python
# Если данных мало - используем синтетические примеры
from sklearn.neighbors import NearestNeighbors

def augment_data(X, y, k=5):
    """Генерация синтетических точек между реальными"""

    nn = NearestNeighbors(n_neighbors=k)
    nn.fit(X)

    synthetic_X = []
    synthetic_y = []

    for i in range(len(X)):
        # Находим ближайших соседей
        distances, indices = nn.kneighbors([X[i]])

        # Интерполируем
        for j in indices[0][1:]:  # Пропускаем саму точку
            alpha = np.random.uniform(0.2, 0.8)
            new_x = alpha * X[i] + (1 - alpha) * X[j]
            new_y = alpha * y[i] + (1 - alpha) * y[j]

            synthetic_X.append(new_x)
            synthetic_y.append(new_y)

    return np.vstack([X, synthetic_X]), np.vstack([y, synthetic_y])
```

---

## 🚀 План реализации

### Этап 1: Подготовка данных (2-3 дня)

- [ ] Оцифровка всех 21,000 протоколов
- [ ] Геокодирование адресов (с кешем)
- [ ] Очистка выбросов и аномалий
- [ ] Формирование train/val/test splits
- [ ] Feature engineering (spatial + temporal)

### Этап 2: Baseline модели (3-5 дней)

- [ ] Статическая модель (Multi-Output NN)
- [ ] Простая временная модель (Seasonal features)
- [ ] Оценка метрик на тестовой выборке
- [ ] Определение baseline качества

### Этап 3: Advanced модели (1-2 недели)

- [ ] Ensemble из специализированных моделей
- [ ] LSTM/GRU для временных рядов
- [ ] Transformer-based модель
- [ ] Kriging / Gaussian Process
- [ ] Hyperparameter tuning

### Этап 4: Визуализация (3-5 дней)

- [ ] Генерация heatmap для каждого параметра
- [ ] Интерактивная карта с Leaflet/MapBox
- [ ] Dashboard для анализа территорий
- [ ] Экспорт карт (PNG, GeoJSON)

### Этап 5: Production deployment (1 неделя)

- [ ] API для инференса модели
- [ ] Batch prediction для новых данных
- [ ] Model versioning (MLflow)
- [ ] Monitoring и retraining pipeline

---

## 📖 Ссылки на исследования

**Базис:**
- Ляпин Д.С. "Программно-математические средства моделирования системных связей на основе анализа интервальных данных"
- Доказано: нейросетевые модели эффективны для аппроксимации интервальных данных

**Дополнительная литература:**
- Kriging и геостатистика: Cressie, N. (1993). Statistics for Spatial Data
- Deep Learning для временных рядов: Lim, B., et al. (2021). Temporal Fusion Transformers
- Spatial ML: Garrido-Merchán, E. C., et al. (2020). Neural Networks for Spatial Data

---

## 💡 Итоговые рекомендации

### Для начала:

1. **Статическая модель** (более простая, быстрее результат)
   - Multi-Output Neural Network
   - Входы: lat, lon, sourceType, depth
   - Выходы: все 15-17 параметров
   - Метрики: MAE, R², compliance accuracy

2. **Если данных достаточно** → добавить динамику
   - Seasonal features (месяц, сезон)
   - Долгосрочный тренд (год)
   - Оценка улучшения точности

3. **Визуализация ОБЯЗАТЕЛЬНА**
   - Карты делают результаты понятными
   - Помогают выявить пространственные паттерны
   - Бизнес-ценность (можно продавать доступ к картам)

### Мои мысли по вашему подходу:

✅ **Очень грамотно** - использование нейросетей для аппроксимации
✅ **Научно обоснованно** - опирается на вашу диссертацию
✅ **Практично** - реальная польза для потребителей
✅ **Масштабируемо** - можно расширить на другие регионы

**Что я бы добавил:**
- Uncertainty quantification (Bayesian NN или GP)
- Interpretability (SHAP, LIME)
- Active learning (где бурить новые скважины для улучшения модели)

---

**Готово к обсуждению и уточнению!**
