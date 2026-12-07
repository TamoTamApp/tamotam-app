
import { analytics, crashlytics } from "../../../helpers/firebase";
import axios, { AxiosResponse } from 'axios';

import { publishStoredEvents } from '../../../common/publishStoredEvents';
import writeItemToStorage from '../../../common/writeItemToStorage';
import { Event } from '../../../interfaces/event';
import {
  PREDICTHQ_ACCESS_TOKEN,
  PREDICTHQ_CATEGORIES,
  PREDICTHQ_LOCATIONS
  // @ts-ignore
} from '@env';

export const SET_EVENTS = 'SET_EVENTS';

export const fetchPredictHqEvents: () => (dispatch: any) => void = () => {
  return async (dispatch: any) => {
    const storedPromise: Promise<Event[]> = publishStoredEvents(dispatch);
    const fetched: Event[] = [];

    await axios({
      headers: {
        Authorization: `Bearer ${PREDICTHQ_ACCESS_TOKEN}`,
        Accept: 'application/json',
      },
      method: 'GET',
      params: {
        category: PREDICTHQ_CATEGORIES,
        "saved_location.location_id": PREDICTHQ_LOCATIONS,
      },
      url: 'https://api.predicthq.com/v1/events/',
    })
      .then((response: AxiosResponse<any, any>) => {
        for (const id in response.data.results) {
          fetched.push({
            id: 'predicthq' + response.data.results[id].id,
            date: new Date(response.data.results[id].start),
            description: response.data.results[id].description,
            imageUrl: '',
            isUserEvent: false,
            latitude: response.data.results[id].location[1],
            longitude: response.data.results[id].location[0],
            title: response.data.results[id].title,
          });
        }
        if (fetched.length > 0) {
          dispatch({
            type: SET_EVENTS,
            events: fetched,
          });
        }
        analytics().logEvent('custom_log', {
          description:
            '--- Analytics: store -> actions -> skiRegEvents -> fetchPredictHqEvents -> try, fetched: ' +
            fetched.length,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error) {
          analytics().logEvent('custom_log', {
            description:
              '--- Analytics: store -> actions -> fetchPredictHqEvents -> catch, error: ' +
              error,
          });
          crashlytics().recordError(error);
        }
      })
      .finally(async () => {
        const eventsInStorage: Event[] = await storedPromise;
        eventsInStorage.push(...fetched);
        writeItemToStorage(eventsInStorage);
        analytics().logEvent('custom_log', {
          description:
            '--- Analytics: store -> actions -> fetchPredictHqEvents -> finally',
        });
      });
  };
};
