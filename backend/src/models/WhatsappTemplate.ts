import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  ForeignKey,
  BelongsTo,
  CreatedAt,
  UpdatedAt,
  Default
} from "sequelize-typescript";
import Whatsapp from "./Whatsapp";
import Company from "./Company";

@Table({ tableName: "WhatsappTemplates" })
class WhatsappTemplate extends Model<WhatsappTemplate> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Whatsapp)
  @Column
  whatsappId: number;

  @BelongsTo(() => Whatsapp)
  whatsapp: Whatsapp;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  name: string;

  @AllowNull(false)
  @Default("pt_BR")
  @Column(DataType.STRING(10))
  language: string;

  @AllowNull(true)
  @Column(DataType.STRING(50))
  category: "AUTHENTICATION" | "MARKETING" | "UTILITY";

  @AllowNull(true)
  @Default("PENDING")
  @Column(DataType.STRING(50))
  status: "PENDING" | "APPROVED" | "REJECTED" | "PAUSED" | "DISABLED";

  @AllowNull(true)
  @Column(DataType.JSONB)
  components: object;

  @AllowNull(true)
  @Column(DataType.STRING(100))
  metaTemplateId: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  rejectionReason: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default WhatsappTemplate;

