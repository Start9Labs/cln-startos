import { sdk } from '../sdk'
import { experimental } from './config/experimental'
import { config } from './config/config'
import { plugins } from './config/plugins'
import { watchtower } from './watchtower/watchtower'
import { createRune } from './generateRune'
import { revokeRunes } from './revokeRunes'
import { clnrestConnection } from './clnrestConnection'
import { deleteGossipStore } from './deleteGossipStore'
import { resetPassword } from './resetPassword'
import { watchtowerInfo } from './watchtower/watchtowerInfo'
import { watchtowerClientInfo } from './watchtower/watchtowerClientInfo'
import { rescanBlockchain } from './rescanBlockchain'
import { nodeInfo } from './nodeInfo'
import { displaySeed } from './displaySeed'
import { clearnetVpn } from './clearnetVpn'
import { databaseReplica } from './databaseReplica'
import { restoreDatabase } from './restoreDatabase'
import { decodeInvoiceAction } from './decodeInvoice'
import { payInvoice } from './payInvoice'
import { receivePayment } from './receivePayment'
import {
  clbossIgnoreOnchain,
  clbossNoticeOnchain,
  clbossStatus,
  clbossUnmanage,
} from './clboss'

export const actions = sdk.Actions.of()
  .addAction(config)
  .addAction(displaySeed)
  .addAction(experimental)
  .addAction(plugins)
  .addAction(watchtower)
  .addAction(clnrestConnection)
  .addAction(createRune)
  .addAction(revokeRunes)
  .addAction(deleteGossipStore)
  .addAction(resetPassword)
  .addAction(watchtowerInfo)
  .addAction(watchtowerClientInfo)
  .addAction(rescanBlockchain)
  .addAction(nodeInfo)
  .addAction(clearnetVpn)
  .addAction(databaseReplica)
  .addAction(restoreDatabase)
  .addAction(decodeInvoiceAction)
  .addAction(payInvoice)
  .addAction(receivePayment)
  .addAction(clbossStatus)
  .addAction(clbossIgnoreOnchain)
  .addAction(clbossNoticeOnchain)
  .addAction(clbossUnmanage)

// @TODO generate-lnlink
