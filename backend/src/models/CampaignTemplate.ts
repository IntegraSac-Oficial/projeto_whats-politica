import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  ForeignKey,
  BelongsTo
} from "sequelize-typescript";
import Company from "./Company";
import User from "./User";

@Table({ tableName: "CampaignTemplates" })
class CampaignTemplate extends Model<CampaignTemplate> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  name: string;

  @Column({ type: "TEXT" })
  message1: string;

  @Column({ type: "TEXT" })
  message2: string;

  @Column({ type: "TEXT" })
  message3: string;

  @Column({ type: "TEXT" })
  message4: string;

  @Column({ type: "TEXT" })
  message5: string;

  @Column({ type: "TEXT" })
  confirmationMessage1: string;

  @Column({ type: "TEXT" })
  confirmationMessage2: string;

  @Column({ type: "TEXT" })
  confirmationMessage3: string;

  @Column({ type: "TEXT" })
  confirmationMessage4: string;

  @Column({ type: "TEXT" })
  confirmationMessage5: string;

  @Column
  confirmation: boolean;

  @Column
  statusTicket: string;

  @Column
  openTicket: string;

  @Column
  confirmationTimeoutHours: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;
}

export default CampaignTemplate;

