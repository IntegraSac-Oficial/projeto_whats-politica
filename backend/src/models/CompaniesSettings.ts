/** 
 * @TercioSantos-0 |
 * model/CompaniesSettings |
 * @descrição:modelo para tratar as configurações das empresas 
 */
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
    Default
  } from "sequelize-typescript";
  import Company from "./Company";
 
  
  @Table({ tableName: "CompaniesSettings" })
  class CompaniesSettings extends Model<CompaniesSettings> {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => Company)
    @Column
    companyId: number;
  
    @BelongsTo(() => Company)
    company: Company;
  
    @Column
    hoursCloseTicketsAuto: string;

    @Column
    chatBotType: string;

    @Column
    acceptCallWhatsapp: string;

    //inicio de opções: enabled ou disabled
    @Column
    userRandom: string; 

    @Column
    sendGreetingMessageOneQueues: string; 

    @Column
    sendSignMessage: string; 

    @Column
    sendFarewellWaitingTicket: string; 

    @Column
    userRating: string; 

    @Column
    sendGreetingAccepted: string; 

    @Column
    CheckMsgIsGroup: string; 

    @Column
    sendQueuePosition: string; 

    @Column
    scheduleType: string; 

    @Column
    acceptAudioMessageContact: string; 

    @Column
    sendMsgTransfTicket: string;

    @Column
    enableLGPD: string; 

    @Column
    requiredTag: string; 

    @Column
    lgpdDeleteMessage: string; 

    @Column
    lgpdHideNumber: string; 

    @Column
    lgpdConsent: string;

    @Column
    lgpdLink: string

    //fim de opções: enabled ou disabled 
    @Column
    lgpdMessage: string

    @CreatedAt
    createdAt: Date;
  
    @UpdatedAt
    updatedAt: Date;

    @Default(false)
    @Column
    DirectTicketsToWallets: boolean;

    @Default(false)
    @Column
    closeTicketOnTransfer: boolean;

    @Column
    transferMessage: string

    @Column
    greetingAcceptedMessage: string

    @Column
    AcceptCallWhatsappMessage: string

    @Column
    sendQueuePositionMessage: string

    @Column
    showNotificationPending: boolean;

    // * Transcrição de áudio via IA
    @Column
    useAiTranscriber: string;

    @Column
    aiTranscriberOpenAiApiKey: string;

    @Column
    aiTranscriberGroqApiKey: string;

    @Column
    aiTranscriberGeminiApiKey: string;

    @Column
    aiTranscriptionExecutionMethodOnNormalTickets: string;

    @Column
    aiTranscriptionExecutionMethodOnGroupTickets: string;

    @Column
    aiTranscriptionPrivateModeOnNormalTickets: string;

    @Column
    aiTranscriptionPrivateModeOnGroupTickets: string;

    @Column
    aiTranscriptionModelOnNormalTickets: string;

    @Column
    aiTranscriptionModelOnGroupTickets: string;

    // * Correção de texto via IA
    @Column
    useTextCorrector: string;

    @Column
    textCorrectorModel: string;

    @Column
    textCorrectorOpenAiApiKey: string;

    @Column
    textCorrectorGroqApiKey: string;

    @Column
    textCorrectorGeminiApiKey: string;
  }
  
  export default CompaniesSettings;