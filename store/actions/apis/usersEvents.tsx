

import { analytics, crashlytics, firestore, storage } from "../../../helpers/firebase";
import { readEventsCacheOnce } from '../../../common/eventsCache';

import writeItemToStorage from '../../../common/writeItemToStorage';
import { Event } from '../../../interfaces/event';
import {
  FIRESTORE_COLLECTION,
  // @ts-ignore
} from '@env';

export const SET_EVENTS = 'SET_EVENTS';

export const fetchUsersEvents: () => (dispatch: any) => void = () => {
  return async (dispatch: any) => {
    let eventsInStorage: Event[] | null | any = await readEventsCacheOnce();
    if (!Array.isArray(eventsInStorage)) {
      eventsInStorage = [];
    }
    const storedIds = new Set(
      Array.isArray(eventsInStorage)
        ? eventsInStorage.map((event: Event) => event.id)
        : [],
    );
    let imageUrlPath: string = "";

    await firestore()
      .collection(FIRESTORE_COLLECTION)
      .get()
      .then(querySnapshot => {
        querySnapshot.forEach(async documentSnapshot => {
          await storage().ref(documentSnapshot.data().imageUrl).getDownloadURL()
            .then((imageUrlStorage) => {
              imageUrlPath = imageUrlStorage;

              analytics().logEvent('custom_log', {
                description:
                  '--- Analytics: store -> actions -> usersEvents -> fetchUsersEvents -> then -> then2'
              });
            }).catch((error: unknown) => {
              if (error instanceof Error) {
                imageUrlPath = "";

                analytics().logEvent('custom_log', {
                  description:
                    '--- Analytics: store -> actions -> usersEvents -> fetchUsersEvents -> then -> catch, error: ' +
                    error,
                });
                crashlytics().recordError(error);
              }
            });

          eventsInStorage.push({
            id: documentSnapshot.data().id,
            date: new Date(documentSnapshot.data().date.seconds * 1000),
            description: documentSnapshot.data().description,
            // @ts-ignore
            firestoreDocumentId: documentSnapshot.ref._documentPath._parts[1],
            imageUrl: imageUrlPath,
            isUserEvent: documentSnapshot.data().isUserEvent,
            latitude: documentSnapshot.data().latitude,
            longitude: documentSnapshot.data().longitude,
            title: documentSnapshot.data().title,
          });
        });
        analytics().logEvent('custom_log', {
          description:
            '--- Analytics: store -> actions -> usersEvents -> fetchUsersEvents -> then, events: ' +
            (Array.isArray(eventsInStorage) ? eventsInStorage.length : 0),
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error) {
          analytics().logEvent('custom_log', {
            description:
              '--- Analytics: store -> actions -> usersEvents -> fetchUsersEvents -> catch, error: ' +
              error,
          });
          crashlytics().recordError(error);
        }
      })
      .finally(() => {
        // TODO: Temporary solution with the "setTimeout", make it properly with async actions (redux-thunk).
        setTimeout(() => {
          const fresh: Event[] = Array.isArray(eventsInStorage)
            ? eventsInStorage.filter((event: Event) => !storedIds.has(event.id))
            : [];
          if (fresh.length > 0) {
            dispatch({
              type: SET_EVENTS,
              events: fresh,
            });
          }
          writeItemToStorage(eventsInStorage);
        }, 1000);
        analytics().logEvent('custom_log', {
          description:
            '--- Analytics: store -> actions -> usersEvents -> fetchUsersEvents -> finally',
        });
      });
  };
};
