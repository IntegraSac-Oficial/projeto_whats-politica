import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  ForeignKey,
  BelongsTo,
  BelongsToMany,
  Default,
  AllowNull,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import User from "./User";
import Contact from "./Contact";
import PoliticalEventContact from "./PoliticalEventContact";

@Table({ tableName: "PoliticalEvents" })
class PoliticalEvent extends Model<PoliticalEvent> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @AllowNull(true)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column
  title: string;

  @AllowNull(false)
  @Column(DataType.ENUM(
    "Reunião", "Visita", "Comício", "Audiência Pública",
    "Sessão", "Inauguração", "Evento Social", "Outros"
  ))
  type: string;

  @AllowNull(false)
  @Column(DataType.DATE)
  startDate: Date;

  @AllowNull(false)
  @Column(DataType.DATE)
  endDate: Date;

  @AllowNull(false)
  @Default("Planejado")
  @Column(DataType.ENUM("Planejado", "Confirmado", "Realizado", "Cancelado"))
  status: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  description: string;

  @AllowNull(true)
  @Column
  location: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  notes: string;

  @BelongsToMany(() => Contact, () => PoliticalEventContact)
  contacts: Contact[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default PoliticalEvent;
