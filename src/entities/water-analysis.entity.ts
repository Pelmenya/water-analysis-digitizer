import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';

/**
 * Основная таблица с информацией об анализе воды
 */
@Entity('water_analyses')
export class WaterAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Информация о протоколе
  @Column({ name: 'protocol_number', type: 'varchar', length: 50, unique: true })
  protocolNumber: string;

  @Column({ name: 'protocol_date', type: 'date' })
  protocolDate: Date;

  // Заказчик
  @Column({ name: 'client_full_name', type: 'varchar', length: 255 })
  clientFullName: string;

  @Column({ name: 'client_contact', type: 'varchar', length: 255, nullable: true })
  clientContact: string | null;

  // Объект исследования
  @Column({ name: 'sample_address', type: 'text', nullable: true })
  sampleAddress: string | null;

  // Территориальная принадлежность (из имени файла)
  @Column({ name: 'territory', type: 'varchar', length: 100, nullable: true })
  territory: string | null; // Город/район (Раменское, Чехов, ИП и т.д.)

  @Column({ name: 'location', type: 'varchar', length: 255, nullable: true })
  location: string | null; // Конкретная локация (ТЦ Карусель, ФМ Молодежный и т.д.)

  @Column({ name: 'full_location', type: 'varchar', length: 500, nullable: true })
  fullLocation: string | null; // Полная локация из имени файла (fallback для адреса)

  @Column({
    name: 'water_source_type',
    type: 'enum',
    enum: ['central_water', 'local_water', 'well', 'borehole', 'unknown'],
    default: 'unknown',
  })
  waterSourceType: 'central_water' | 'local_water' | 'well' | 'borehole' | 'unknown';

  @Column({ name: 'water_source_depth', type: 'decimal', precision: 6, scale: 2, nullable: true })
  waterSourceDepth: number | null;

  // Внешний вид
  @Column({ name: 'appearance_clear', type: 'boolean', default: false })
  appearanceClear: boolean;

  @Column({ name: 'appearance_turbid', type: 'boolean', default: false })
  appearanceTurbid: boolean;

  @Column({ name: 'appearance_turbid_over_time', type: 'boolean', default: false })
  appearanceTurbidOverTime: boolean;

  @Column({ name: 'appearance_description', type: 'text', nullable: true })
  appearanceDescription: string | null;

  // Даты
  @Column({ name: 'sampling_date', type: 'date' })
  samplingDate: Date;

  @Column({ name: 'testing_date', type: 'date' })
  testingDate: Date;

  // Метаданные
  @Column({ name: 'responsible_person', type: 'varchar', length: 255, nullable: true })
  responsiblePerson: string | null;

  @Column({ name: 'responsible_position', type: 'varchar', length: 255, nullable: true })
  responsiblePosition: string | null;

  @Column({ name: 'sanpin_reference', type: 'varchar', length: 255, nullable: true })
  sanpinReference: string | null;

  @Column({ name: 'laboratory_name', type: 'varchar', length: 255, nullable: true })
  laboratoryName: string | null;

  @Column({ name: 'notes', type: 'text', array: true, nullable: true })
  notes: string[] | null;

  // Сырые данные
  @Column({ name: 'original_filename', type: 'varchar', length: 500 })
  originalFilename: string;

  @Column({ name: 'raw_document_text', type: 'text', nullable: true })
  rawDocumentText: string | null;

  @Column({ name: 'parsing_metadata', type: 'jsonb', nullable: true })
  parsingMetadata: Record<string, unknown> | null;

  // Связь с параметрами
  @OneToMany(() => WaterParameter, (parameter) => parameter.analysis, {
    cascade: true,
    eager: true,
  })
  parameters: WaterParameter[];

  // Временные метки
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
