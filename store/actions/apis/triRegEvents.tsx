
import { analytics, crashlytics } from "../../../helpers/firebase";
import axios, { AxiosResponse } from 'axios';

import { publishStoredEvents } from '../../../common/publishStoredEvents';
import writeItemToStorage from '../../../common/writeItemToStorage';
import { Event } from '../../../interfaces/event';

export const SET_EVENTS = 'SET_EVENTS';

export const fetchTriRegEvents: () => (dispatch: any) => void = () => {
  return async (dispatch: any) => {
    const storedPromise: Promise<Event[]> = publishStoredEvents(dispatch);
    const fetched: Event[] = [];

    await axios({
      method: 'GET',
      url: 'https://www.trireg.com/api/search',
    })
      .then((response: AxiosResponse<any, any>) => {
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

          fetched.push({
            id: 'trireg' + response.data.MatchingEvents[EventId].EventId,
            date: new Date(dateInMilliseconds),
            description: response.data.MatchingEvents[EventId].PresentedBy,
            imageUrl: '',
            isUserEvent: false,
            latitude: response.data.MatchingEvents[EventId].Latitude,
            longitude: response.data.MatchingEvents[EventId].Longitude,
            title: response.data.MatchingEvents[EventId].EventName,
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
            '--- Analytics: store -> actions -> triRegEvents -> fetchTriRegEvents -> try, fetched: ' +
            fetched.length,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error) {
          analytics().logEvent('custom_log', {
            description:
              '--- Analytics: store -> actions -> triRegEvents -> fetchTriRegEvents -> catch, error: ' +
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
            '--- Analytics: store -> actions -> triRegEvents -> fetchTriRegEvents -> finally',
        });
      });
  };
};
