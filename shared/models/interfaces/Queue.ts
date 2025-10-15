import { IUserQueue } from "./UserQueue";

export interface IQueue {
  id: number;
  name: string;
  color: string;
  UserQueue: IUserQueue; // TODO: Verificar se é um array de UserQueue ou não
}