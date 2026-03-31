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
  DataType,
  BeforeUpdate
} from "sequelize-typescript";
import Pipeline from "./Pipeline";
import PipelineStage from "./PipelineStage";
import Contact from "./Contact";
import Ticket from "./Ticket";
import Order from "./Order";
import User from "./User";
import Company from "./Company";
import OpportunityHistory from "./OpportunityHistory";
import OpportunityProduct from "./OpportunityProduct";

@Table({ tableName: "Opportunities" })
class Opportunity extends Model<Opportunity> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  title: string;

  @Column(DataType.TEXT)
  description: string;

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  value: number;

  @Column(DataType.DATE)
  expectedCloseDate: Date;

  @Column(DataType.DATE)
  closedAt: Date;

  @Default("open")
  @Column
  status: string; // 'open', 'won', 'lost'

  @Column
  lossReason: string;

  @Column
  probabilityRate: number; // 0-100%

  @Default("medium")
  @Column
  priority: string; // 'low', 'medium', 'high', 'urgent'

  @Column
  source: string; // Origin of the lead

  @Default(0)
  @Column
  position: number;

  @ForeignKey(() => Pipeline)
  @Column
  pipelineId: number;

  @BelongsTo(() => Pipeline)
  pipeline: Pipeline;

  @ForeignKey(() => PipelineStage)
  @Column
  stageId: number;

  @BelongsTo(() => PipelineStage)
  stage: PipelineStage;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Ticket)
  @Column
  ticketId: number;

  @BelongsTo(() => Ticket)
  ticket: Ticket;

  @ForeignKey(() => Order)
  @Column
  orderId: number;

  @BelongsTo(() => Order)
  order: Order;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => OpportunityHistory, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  history: OpportunityHistory[];

  @HasMany(() => OpportunityProduct, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  products: OpportunityProduct[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  // Hook para registrar mudanças de estágio automaticamente
  @BeforeUpdate
  static async logStageChange(instance: Opportunity, options: any) {
    if (instance.changed("stageId")) {
      const previousStageId = instance.previous("stageId");
      const newStageId = instance.stageId;

      // Registrar no histórico será feito no service para ter acesso ao userId
      // Aqui apenas garantimos que o status seja atualizado baseado no estágio
      if (newStageId) {
        const newStage = await PipelineStage.findByPk(newStageId);
        if (newStage) {
          if (newStage.isClosed) {
            if (newStage.isWon) {
              instance.status = "won";
              if (!instance.closedAt) {
                instance.closedAt = new Date();
              }
            } else if (newStage.isLost) {
              instance.status = "lost";
              if (!instance.closedAt) {
                instance.closedAt = new Date();
              }
            }
          } else {
            // Se voltar para um estágio não fechado, reabrir
            if (instance.status === "won" || instance.status === "lost") {
              instance.status = "open";
              instance.closedAt = null;
            }
          }
        }
      }
    }
  }
}

export default Opportunity;

