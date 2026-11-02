import {getStore} from '@netlify/blobs';
import {createRoomsHandler} from '../../server/rooms.mjs';
export default async request=>createRoomsHandler(getStore({name:'relay-friend-rooms-v1',consistency:'strong'}))(request);
