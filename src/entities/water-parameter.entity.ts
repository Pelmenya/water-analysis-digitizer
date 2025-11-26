import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { WaterAnalysis } from './water-analysis.entity';

/**
 * Enum для стандартных параметров воды
 * Всегда фиксированный список из 17 параметров
 */
export enum WaterParameterName {
  TEMPERATURE = 'temperature',
  ODOR = 'odor',
  PH = 'ph',
  COLOR = 'color',
  TURBIDITY = 'turbidity',
  CONDUCTIVITY = 'conductivity',
  MINERALIZATION = 'mineralization',
  HARDNESS = 'hardness',
  MAGNESIUM = 'magnesium',
  OXIDABILITY = 'oxidability',
  IRON = 'iron',
  MANGANESE = 'manganese',
  SULFIDES = 'sulfides',
  HYDROGEN_SULFIDE = 'hydrogen_sulfide',
  NITRATES = 'nitrates',
  FLUORIDES = 'fluorides',
  // Опциональные (могут быть добавлены в будущем)
  AMMONIA = 'ammonia',
  CHLORIDES = 'chlorides',
  SULFATES = 'sulfates',
  NITRITES = 'nitrites',
}

/**
 * Таблица с параметрами воды
 * Каждый параметр - отдельная запись
 */
@Entity('water_parameters')
@Index(['analysisId', 'parameterName'], { unique: true }) // Уникальная пара: анализ + параметр
export class WaterParameter {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Связь с анализом
  @Column({ name: 'analysis_id', type: 'uuid' })
  analysisId: string;

  @ManyToOne(() => WaterAnalysis, (analysis) => analysis.parameters, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'analysis_id' })
  analysis: WaterAnalysis;

  // Тип параметра (стандартизированный)
  @Column({
    name: 'parameter_name',
    type: 'enum',
    enum: WaterParameterName,
  })
  parameterName: WaterParameterName;

  // Отображаемое название (из документа)
  @Column({ name: 'display_name', type: 'varchar', length: 255 })
  displayName: string;

  // Единица измерения
  @Column({ name: 'unit', type: 'varchar', length: 50 })
  unit: string;

  // Измеренное значение
  @Column({ name: 'measured_value', type: 'decimal', precision: 12, scale: 4 })
  measuredValue: number;

  // Флаги для специальных случаев
  @Column({ name: 'is_less_than', type: 'boolean', default: false })
  isLessThan: boolean; // Для "<0,01"

  @Column({ name: 'is_greater_than', type: 'boolean', default: false })
  isGreaterThan: boolean; // Для ">100"

  @Column({ name: 'is_approximate', type: 'boolean', default: false })
  isApproximate: boolean; // Для "~5.0"

  @Column({ name: 'original_value_text', type: 'varchar', length: 100, nullable: true })
  originalValueText: string | null; // Сохраняем оригинал: "1н", "2 н"

  // ПДК и нормативы (может быть текстом или числом)
  @Column({ name: 'limit_russia', type: 'varchar', length: 100, nullable: true })
  limitRussia: string | null;

  @Column({ name: 'limit_eec', type: 'varchar', length: 100, nullable: true })
  limitEec: string | null;

  @Column({ name: 'limit_who', type: 'varchar', length: 100, nullable: true })
  limitWho: string | null;

  // Соответствие нормам
  @Column({ name: 'is_compliant', type: 'boolean', nullable: true })
  isCompliant: boolean | null;

  @Column({ name: 'exceeds_by_factor', type: 'decimal', precision: 8, scale: 2, nullable: true })
  exceedsByFactor: number | null; // Во сколько раз превышает

  @Column({ name: 'compliance_details', type: 'text', nullable: true })
  complianceDetails: string | null;

  // Методика испытания
  @Column({ name: 'test_method', type: 'varchar', length: 500, nullable: true })
  testMethod: string | null;

  // Временная метка
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
