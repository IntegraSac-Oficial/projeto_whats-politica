import {
  Table,
  Column,
  CreatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  ForeignKey,
  BelongsTo
} from "sequelize-typescript";
import Campaign from "./Campaign";
import User from "./User";

@Table({ tableName: "CampaignAuditLog" })
class CampaignAuditLog extends Model<CampaignAuditLog> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Campaign)
  @Column
  campaignId: number;

  @BelongsTo(() => Campaign)
  campaign: Campaign;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @Column
  action: string; // created, updated, started, paused, restarted, stopped, deleted

  @Column({ type: "TEXT" })
  details: string;

  @CreatedAt
  createdAt: Date;
}

export default CampaignAuditLog;

