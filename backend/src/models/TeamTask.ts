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
  HasMany,
  Default,
  AllowNull,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import User from "./User";
import Contact from "./Contact";
import Chamado from "./Chamado";
import PoliticalEvent from "./PoliticalEvent";
import TeamTaskItem from "./TeamTaskItem";

@Table({ tableName: "TeamTasks" })
class TeamTask extends Model<TeamTask> {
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
  @AllowNull(false)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  title: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  description: string;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  dueDate: string;

  @AllowNull(false)
  @Default("media")
  @Column(DataType.ENUM("baixa", "media", "alta", "urgente"))
  priority: string;

  @AllowNull(false)
  @Default("pendente")
  @Column(DataType.ENUM("pendente", "em_andamento", "concluida", "atrasada"))
  status: string;

  @ForeignKey(() => Contact)
  @AllowNull(true)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Chamado)
  @AllowNull(true)
  @Column
  chamadoId: number;

  @BelongsTo(() => Chamado)
  chamado: Chamado;

  @ForeignKey(() => PoliticalEvent)
  @AllowNull(true)
  @Column
  politicalEventId: number;

  @BelongsTo(() => PoliticalEvent)
  politicalEvent: PoliticalEvent;

  @HasMany(() => TeamTaskItem)
  items: TeamTaskItem[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default TeamTask;
