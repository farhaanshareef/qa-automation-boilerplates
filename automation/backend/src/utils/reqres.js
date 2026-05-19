import { ReqresClient } from '../clients/reqresClient.js';

export function freshClient() {
  return new ReqresClient();
}
