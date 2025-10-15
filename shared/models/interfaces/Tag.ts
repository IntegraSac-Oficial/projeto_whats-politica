export interface ITag {
  id: number;
  name: string;
  color: string;
  kanban?: number;
  companyId?: number;
  timeLane?: number;
  nextLaneId?: number;
  greetingMessageLane?: string;
  rollbackLaneId?: number;
  createdAt?: Date;
  updatedAt?: Date;
}