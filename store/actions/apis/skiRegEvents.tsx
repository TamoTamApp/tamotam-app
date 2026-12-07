
import { analytics, crashlytics } from "../../../helpers/firebase";
import axios, { AxiosResponse } from 'axios';

import { publishStoredEvents } from '../../../common/publishStoredEvents';
import writeItemToStorage from '../../../common/writeItemToStorage';
import { Event } from '../../../interfaces/event';
import {
  SKIREG_NUMBER_OF_PAGES,
  // @ts-ignore
} from '@env';

export const SET_EVENTS = 'SET_EVENTS';

export const fetchSkiRegEvents: () => (dispatch: any) => void = () => {
  return async (dispatch: any) => {
    const storedPromise: Promise<Event[]> = publishStoredEvents(dispatch);
    const fetched: Event[] = [];

    for (let page: number = 0; page < SKIREG_NUMBER_OF_PAGES; page++) {
      await axios({
        method: 'GET',
        url: `https://www.skireg.com/api/search/search?startpage=${page}`,
      })
        .then((response: AxiosResponse<any, any>) => {
          const pageEvents: Event[] = [];
          for (const EventId in response.data.MatchingEvents) {
            const arrayByDashSignDivider =
              response.data.MatchingEvents[EventId].EventDate.match(/\d+/g);
            const checkForDash = /-/.test(
              response.data.MatchingEvents[EventId].EventDate,
            )
              ? -1
              : +1;
            const dateInMilliseconds =
              +arrayByDashSignDivider[0] +
              checkForDash *
              (arrayByDashSignDivider[1].slice(0, 2) * 3.6e6 +
                arrayByDashSignDivider[1].slice(-2) * 6e4);

            const pageEvent: Event = {
              id: 'skireg' + response.data.MatchingEvents[EventId].EventId,
              date: new Date(dateInMilliseconds),
              description: response.data.MatchingEvents[EventId].PresentedBy,
              imageUrl: '',
              isUserEvent: false,
              latitude: response.data.MatchingEvents[EventId].Latitude,
              longitude: response.data.MatchingEvents[EventId].Longitude,
              title: response.data.MatchingEvents[EventId].EventName,
            };
            fetched.push(pageEvent);
            pageEvents.push(pageEvent);
          }
          if (pageEvents.length > 0) {
            dispatch({
              type: SET_EVENTS,
              events: pageEvents,
            });
          }
          analytics().logEvent('custom_log', {
            description:
              '--- Analytics: store -> actions -> skiRegEvents -> fetchSkiRegEvents -> try, pageEvents: ' +
              pageEvents.length,
          });
        })
        .catch((error: unknown) => {
          if (error instanceof Error) {
            analytics().logEvent('custom_log', {
              description:
                '--- Analytics: store -> actions -> skiRegEvents -> fetchSkiRegEvents -> catch, error: ' +
                error,
            });
            crashlytics().recordError(error);
          }
        })
        .finally(() => {
          analytics().logEvent('custom_log', {
            description:
              '--- Analytics: store -> actions -> skiRegEvents -> fetchSkiRegEvents -> finally',
          });
        });
    }
    const eventsInStorage: Event[] = await storedPromise;
    eventsInStorage.push(...fetched);
    writeItemToStorage(eventsInStorage);
  };
};
