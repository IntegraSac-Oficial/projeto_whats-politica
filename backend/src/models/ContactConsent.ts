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
  Default,
  Unique
} from "sequelize-typescript";
import Contact from "./Contact";
import Company from "./Company";

@Table({ tableName: "ContactConsents" })
class ContactConsent extends Model<ContactConsent> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Default(true)
  @Column(DataType.BOOLEAN)
  optIn: boolean;

  @AllowNull(true)
  @Column(DataType.DATE)
  optInDate: Date;

  @AllowNull(true)
  @Column(DataType.DATE)
  optOutDate: Date;

  @AllowNull(true)
  @Column(DataType.TEXT)
  optInSource: string; // "form", "message", "manual", "api", etc.

  @AllowNull(true)
  @Column(DataType.TEXT)
  optOutReason: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  notes: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default ContactConsent;

