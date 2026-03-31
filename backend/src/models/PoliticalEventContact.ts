import {
  Table, Column, Model, ForeignKey, PrimaryKey, AutoIncrement, BelongsTo
} from "sequelize-typescript";
import PoliticalEvent from "./PoliticalEvent";
import Contact from "./Contact";

@Table({ tableName: "PoliticalEventContacts" })
class PoliticalEventContact extends Model<PoliticalEventContact> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => PoliticalEvent)
  @Column
  politicalEventId: number;

  @BelongsTo(() => PoliticalEvent)
  politicalEvent: PoliticalEvent;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;
}

export default PoliticalEventContact;
