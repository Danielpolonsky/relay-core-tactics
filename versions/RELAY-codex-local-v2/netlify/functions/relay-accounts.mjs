import {getStore} from '@netlify/blobs';
import {createAccountsHandler} from '../../server/accounts.mjs';
export default async request=>createAccountsHandler(getStore({name:'relay-accounts-v1',consistency:'strong'}))(request);
