import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Unique,
  Default,
  HasMany,
  ForeignKey,
  BelongsTo,
  BelongsToMany,
  DataType
} from "sequelize-typescript";
import ContactCustomField from "./ContactCustomField";
import Ticket from "./Ticket";
import Company from "./Company";
import Schedule from "./Schedule";
import ContactTag from "./ContactTag";
import Tag from "./Tag";
import ContactWallet from "./ContactWallet";
import User from "./User";
import Whatsapp from "./Whatsapp";
import Chamado from "./Chamado";

@Table
class Contact extends Model<Contact> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  name: string;

  @AllowNull(false)
  @Unique
  @Column
  number: string;

  @AllowNull(false)
  @Default("")
  @Column
  email: string;

  @Default("")
  @Column
  profilePicUrl: string;

  @Default(false)
  @Column
  isGroup: boolean;

  @Column
  lid: string;

  @Default(false)
  @Column
  disableBot: boolean;

  @Default(true)
  @Column
  acceptAudioMessage: boolean;

  @Default(true)
  @Column
  active: boolean;

  @Default("whatsapp")
  @Column
  channel: string;

  // Aba Essenciais — IntegraSac
  @AllowNull(true)
  @Column
  cpf: string;

  @AllowNull(true)
  @Column
  rg: string;

  @AllowNull(true)
  @Column(DataType.DATEONLY)
  birthDate: Date;

  @AllowNull(true)
  @Column
  gender: string;

  // Endereço
  @AllowNull(true)
  @Column
  street: string;

  @AllowNull(true)
  @Column
  addressNumber: string;

  @AllowNull(true)
  @Column
  complement: string;

  @AllowNull(true)
  @Column
  neighborhood: string;

  @AllowNull(true)
  @Column
  city: string;

  @AllowNull(true)
  @Column
  state: string;

  @AllowNull(true)
  @Column
  cep: string;

  // Geoespacial
  @AllowNull(true)
  @Column(DataType.DECIMAL(10, 8))
  latitude: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(11, 8))
  longitude: number;

  // Eleitoral
  @AllowNull(true)
  @Column
  zonaEleitoral: string;

  @AllowNull(true)
  @Column
  secaoEleitoral: string;

  @AllowNull(true)
  @Column
  tituloEleitor: string;

  // Aba Profissional
  @AllowNull(true)
  @Column
  profession: string;

  @AllowNull(true)
  @Column
  workplace: string;

  @Default(false)
  @Column
  worksForPolitician: boolean;

  @AllowNull(true)
  @Column
  functionRole: string;

  // Perfil Político
  @AllowNull(true)
  @Column
  politicalParty: string;

  @AllowNull(true)
  @Default("neutro")
  @Column
  voto: string;

  // Campos extras do formulário
  @AllowNull(true)
  @Column
  sobrenome: string;

  @AllowNull(true)
  @Column
  nomeTratamento: string;

  @AllowNull(true)
  @Column
  pessoaRelacionada: string;

  @AllowNull(true)
  @Column
  unidadeVinculada: string;

  @AllowNull(true)
  @Column
  orgaoEmissor: string;

  @AllowNull(true)
  @Column
  estadoCivil: string;

  @AllowNull(true)
  @Column
  escolaridade: string;

  @AllowNull(true)
  @Column
  tratamento: string;

  @AllowNull(true)
  @Column
  telefoneResidencial: string;

  @AllowNull(true)
  @Column
  telefoneComercial: string;

  @AllowNull(true)
  @Column
  naturalidadePais: string;

  @AllowNull(true)
  @Column
  naturalidadeUF: string;

  @AllowNull(true)
  @Column
  naturalidadeCidade: string;

  @AllowNull(true)
  @Column
  filiacaoPai: string;

  @AllowNull(true)
  @Column
  filiacaoMae: string;

  @AllowNull(true)
  @Column(DataType.JSONB)
  familiares: object;

  // Endereço Comercial
  @AllowNull(true)
  @Column
  cepComercial: string;

  @AllowNull(true)
  @Column
  streetComercial: string;

  @AllowNull(true)
  @Column
  addressNumberComercial: string;

  @AllowNull(true)
  @Column
  complementComercial: string;

  @AllowNull(true)
  @Column
  neighborhoodComercial: string;

  @AllowNull(true)
  @Column
  cityComercial: string;

  @AllowNull(true)
  @Column
  stateComercial: string;

  @AllowNull(true)
  @Column(DataType.JSONB)
  socialMedia: object;

  @AllowNull(true)
  @Column(DataType.TEXT)
  observations: string;

  @AllowNull(true)
  @Column
  sourceOrigin: string;

  @AllowNull(true)
  @Default(null)
  @Column
  isWhatsappValid: boolean;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  @HasMany(() => Ticket)
  tickets: Ticket[];

  @HasMany(() => ContactCustomField)
  extraInfo: ContactCustomField[];

  @HasMany(() => Chamado)
  chamados: Chamado[];

  @HasMany(() => ContactTag)
  contactTags: ContactTag[];

  @BelongsToMany(() => Tag, () => ContactTag)
  tags: Tag[];

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => Schedule, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  schedules: Schedule[];

  @Column
  remoteJid: string;

  @Column
  lgpdAcceptedAt: Date;

  @Column
  pictureUpdated: boolean;

  @Column
  lastProfilePictureAttempt: Date;

  @Column
  get urlPicture(): string | null {
    const urlPicture = this.getDataValue("urlPicture");
    if (urlPicture) {
      return urlPicture === "nopicture.png"
        ? `${process.env.FRONTEND_URL}/nopicture.png`
        : `${process.env.BACKEND_URL}/public/company${this.companyId}/contacts/${urlPicture}`;
    }
    return null;
  }

  @BelongsToMany(() => User, () => ContactWallet, "contactId", "walletId")
  wallets: ContactWallet[];

  @HasMany(() => ContactWallet)
  contactWallets: ContactWallet[];

  @ForeignKey(() => Whatsapp)
  @Column
  whatsappId: number;

  @BelongsTo(() => Whatsapp)
  whatsapp: Whatsapp;
}

export default Contact;
