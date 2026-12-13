import { analytics, crashlytics, firestore, storage } from "../helpers/firebase";
import * as Location from "expo-location";

import useColorScheme from "../hooks/useColorScheme";
import Colors from "../constants/Colors";
import CustomMapStyles from "../constants/CustomMapStyles";
import DateTimePicker from "@react-native-community/datetimepicker";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import MaterialHeaderButton from "../components/MaterialHeaderButton";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  Dispatch,
  MutableRefObject,
  SetStateAction,
} from "react";
import SelectImage from "../components/SelectImage";
import StyledText from "../components/StyledText";
import { addEvent } from "../store/actions/events";
import { useDispatch } from "react-redux";
import { useNetInfo, NetInfoState } from "@react-native-community/netinfo";
import {
  ActivityIndicator,
  Alert,
  ColorSchemeName,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View as PlainView,
} from "react-native";
import { Button, HelperText } from "react-native-paper";
import {
  FALLBACK_REGION,
  canReadCurrentPosition,
  readPositionWithTimeout,
  regionFromCoordinates,
} from "../helpers/deviceRegion";
import { Coordinate } from "../interfaces/coordinate";
import { Event } from "../interfaces/event";
import { HeaderButtons, Item } from "react-navigation-header-buttons";
import { Region } from "../interfaces/region";
import { View } from "../components/Themed";
// @ts-ignore
import { FIRESTORE_COLLECTION } from "@env";

const USER_EVENT_PIN = require("../assets/images/icon-map-user-event.png");

/**
 * The add-event map used to drop this pin on tap. iOS never painted it: the
 * marker was created at 0,0 with tracking already off, so moving it onto the
 * map left an empty bitmap.
 */
function PickedLocationPin({ coordinate }: { coordinate: Coordinate }) {
  const [tracksViewChanges, setTracksViewChanges] = useState<boolean>(Platform.OS === "ios");

  return (
    <Marker
      coordinate={coordinate}
      title="Picked Location"
      tracksViewChanges={tracksViewChanges}
      {...(Platform.OS === "android" ? { icon: USER_EVENT_PIN, image: USER_EVENT_PIN } : {})}
    >
      {Platform.OS === "ios" ? (
        <PlainView
          onLayout={() => {
            setTimeout(() => setTracksViewChanges(false), 300);
          }}
          style={pickedPinStyle}
        >
          <Image resizeMode="contain" source={USER_EVENT_PIN} style={pickedPinStyle} />
        </PlainView>
      ) : null}
    </Marker>
  );
}

const pickedPinStyle = { height: 48, width: 48 };

export default function NewEventScreen({ navigation, route }: any) {
  const colorScheme: ColorSchemeName = useColorScheme();
  const dispatch: any = useDispatch();
  const internetState: NetInfoState = useNetInfo();
  const mapRef: MutableRefObject<null> = useRef<null>(null);
  const centeredOnUser: MutableRefObject<boolean> = useRef<boolean>(false);
  const [dateTimeError, setDateTimeError] = useState<string>("");
  const [dateTimeMode, setDateTimeMode] = useState<string | any>("");
  const [descriptionValue, setDescriptionValue] = useState<string>("");
  const [error, setError] = useState<Error>(new Error(""));
  const [imageUrlStorage, setImageUrlStorage] = useState("");
  const [initialRegionValue, setInitialRegionValue] = useState<Region>(FALLBACK_REGION);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<any | Date>();
  const [selectedLocation, setSelectedLocation] = useState<Coordinate>({
    latitude: 0,
    longitude: 0,
  });
  const [showDatepicker, setShowDatepicker] = useState<boolean>(false);
  const [titleError, setTitleError] = useState<string>("");
  const [titleValue, setTitleValue] = useState<string>("");

  useEffect(() => {
    if (error.message !== "") {
      Alert.alert(
        "Unknown Error ❌",
        "Please report this error by sending an email to us at feedback@tamotam.com. It will help us 🙏\nError details: " + error.message + "\nDate: " + new Date(),
        [{ text: "Okay" }]
      );
      analytics().logEvent("custom_log", {
        description: "--- Analytics: screens -> NewEventScreen -> useEffect[error], error: " + error,
      });
      crashlytics().recordError(error);
    }
  }, [error]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <HeaderButtons HeaderButtonComponent={MaterialHeaderButton}>
          <Item
            color={
              colorScheme === "dark" ? Colors.dark.text : Colors.light.text
            }
            iconName={
              route.params && route.params.showIcon ? "arrow-back" : undefined
            }
            onPress={() => navigation.goBack()}
            title="back"
          />
        </HeaderButtons>
      ),
    });
  }, [navigation]);

  const getUserLocationHandler: () => Promise<void> = useCallback(async () => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> getUserLocationHandler",
    });

    if (Platform.OS === "web") {
      return;
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      analytics().logEvent("custom_log", {
        description: "--- Analytics: screens -> NewEventScreen -> getUserLocationHandler, status: " + status,
      });
      analytics().logEvent("custom_log", {
        description: "--- Analytics: screens -> NewEventScreen -> getUserLocationHandler, Platform.OS: " + Platform.OS,
      });
      if (status !== "granted" || !canReadCurrentPosition(Platform.OS)) {
        return;
      }

      const coords: { latitude: number; longitude: number } | null = await readPositionWithTimeout(
        () => Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      );
      if (coords && !centeredOnUser.current) {
        centeredOnUser.current = true;
        setInitialRegionValue(regionFromCoordinates(coords.latitude, coords.longitude));
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        analytics().logEvent("custom_log", {
          description: "--- Analytics: screens -> NewEventScreen -> getUserLocationHandler -> catch, error: " + error,
        });
        crashlytics().recordError(error);
      }
    }
  }, []);

  useEffect(() => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> useEffect[getUserLocationHandler]",
    });
    getUserLocationHandler();
  }, [getUserLocationHandler]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          color={colorScheme === "dark" ? Colors.dark.text : Colors.light.text}
          size="large"
        />
      </View>
    );
  }

  if (internetState.isConnected === false) {
    return (
      <View style={styles.centered}>
        <StyledText style={styles.title}>
          Please turn on the Internet to use TamoTam.
        </StyledText>
      </View>
    );
  }

  const locationChosen: boolean =
    selectedLocation.latitude !== 0 || selectedLocation.longitude !== 0;

  const onDescriptionChange: (text: SetStateAction<string>) => void = (
    text: SetStateAction<string>
  ) => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onDescriptionChange, text: " + text,
    });
    setDescriptionValue(text);
  };

  const onDateTimeChange: (
    _event: any,
    selectedValueDate: Date | undefined
  ) => void = (_event: any, selectedValueDate: Date | undefined) => {
    if (!selectedDate) {
      setDateTimeError("Error: please select a date and time.");
    }

    if (_event.type === "dismissed") {
      setShowDatepicker(false);
      return;
    }

    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onDateTimeChange, _event: " + _event,
    });
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onDateTimeChange, selectedValueDate: " + selectedValueDate,
    });
    setDateTimeError("")
    setSelectedDate(selectedValueDate);
    setShowDatepicker(false);
  };

  const onLocationChange: (e: {
    nativeEvent: {
      coordinate: Coordinate;
    };
  }) => void = (e: { nativeEvent: { coordinate: Coordinate } }) => {
    if (selectedLocation.latitude === 0 || selectedLocation.longitude === 0) {
      setLocationError("Error: please select a location.");
    }

    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onLocationChange, e.nativeEvent.coordinate: " + e.nativeEvent.coordinate,
    });
    setLocationError("")
    setSelectedLocation({
      latitude: e.nativeEvent.coordinate.latitude,
      longitude: e.nativeEvent.coordinate.longitude,
    });
  };

  const onShowDatePicker: () => void = () => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onShowDatePicker",
    });
    showDateTimeMode("date");
  };

  const onShowTimePicker: () => void = () => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onShowTimePicker",
    });
    showDateTimeMode("time");
  };

  const onTitleChange: (text: SetStateAction<string>) => void = (
    text: SetStateAction<string>
  ) => {
    if (!titleValue.trim()) {
      setTitleError("Error: please enter a title.");
    }

    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> onTitleChange, text: " + text,
    });
    setTitleError("")
    setTitleValue(text);
  };

  const showDateTimeMode: (currentMode: string) => void = (currentMode: string) => {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> showDateTimeMode, currentMode: " + currentMode,
    });
    setShowDatepicker(true);
    setDateTimeMode(currentMode);
  };

  const addEventHandler: () => Promise<void> = async () => {
    let firestoreDocumentIdResponse: string = "";

    analytics().logEvent("custom_log", {
      description: "--- Analytics: screens -> NewEventScreen -> addEventHandler",
    });
    setError(new Error(""));
    setIsLoading(true);

    try {
      const newEvent: Event = {
        id: 'users' + Math.random() * 100000000000000000,
        date: selectedDate,
        description: descriptionValue,
        imageUrl: imageUrlStorage,
        isUserEvent: true,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        title: titleValue,
      };

      firestore()
        .collection(FIRESTORE_COLLECTION)
        .add(newEvent)
        .then((response) => {
          // @ts-ignore
          firestoreDocumentIdResponse = response._documentPath._parts[1];
          analytics().logEvent("custom_log", {
            description: "--- Analytics: screens -> NewEventScreen -> addEventHandler -> try -> then, newEvent: " + newEvent,
          });
        })
        .catch((error: unknown) => {
          if (error instanceof Error) {
            analytics().logEvent("custom_log", {
              description: "--- Analytics: screens -> NewEventScreen -> addEventHandler -> try -> catch, error: " + error,
            });
            crashlytics().recordError(error);
            setError(new Error(error.message));
          }
        })
        .finally(async () => {
          dispatch(addEvent({
            ...newEvent,
            // Those 2 fields must be available only locally.
            firestoreDocumentId: firestoreDocumentIdResponse,
            imageUrl: imageUrlStorage ? await storage().ref(imageUrlStorage).getDownloadURL() : '',
          }));

          analytics().logEvent("custom_log", {
            description: "--- Analytics: screens -> NewEventScreen -> addEventHandler -> finally",
          });
        });
    } catch (error: unknown) {
      if (error instanceof Error) {
        Alert.alert(
          "Error ❌",
          "TamoTam couldn't create an event.\nTry one more time!",
          [{ text: "Okay" }]
        );

        analytics().logEvent("custom_log", {
          description: "--- Analytics: screens -> NewEventScreen -> addEventHandler -> catch, error: " + error,
        });
        crashlytics().recordError(error);
        setError(new Error(error.message));
      }
    } finally {
      analytics().logEvent("custom_log", {
        description: "--- Analytics: screens -> NewEventScreen -> addEventHandler -> finally",
      });
      setIsLoading(false);
    }

    navigation.goBack();
  };

  const Map: () => React.JSX.Element = () => (
    <View style={styles.centered}>
      <MapView
        customMapStyle={CustomMapStyles.CUSTOM_MAP_STYLES}
        followsUserLocation={true}
        initialRegion={initialRegionValue}
        onPress={onLocationChange}
        onUserLocationChange={(event) => {
          const coordinate: { latitude?: number; longitude?: number } | undefined =
            event?.nativeEvent?.coordinate;
          if (
            centeredOnUser.current ||
            coordinate?.latitude == null ||
            coordinate.longitude == null
          ) {
            return;
          }
          centeredOnUser.current = true;
          const nextRegion: Region = regionFromCoordinates(coordinate.latitude, coordinate.longitude);
          setInitialRegionValue(nextRegion);
          const map: { animateToRegion?: (region: Region, duration: number) => void } | null =
            mapRef.current as { animateToRegion?: (region: Region, duration: number) => void } | null;
          map?.animateToRegion?.(nextRegion, 400);
        }}
        provider={PROVIDER_GOOGLE}
        ref={mapRef}
        showsUserLocation={true}
        style={styles.map}
      >
        {locationChosen ? (
          <PickedLocationPin
            coordinate={{
              latitude: selectedLocation.latitude,
              longitude: selectedLocation.longitude,
            }}
          />
        ) : null}
      </MapView>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior="position"
      style={[
        styles.screen,
        {
          backgroundColor:
            colorScheme === "dark"
              ? Colors.dark.background
              : Colors.light.background,
        },
      ]}
    >
      <ScrollView>
        <Map />
        <View style={styles.form}>
          {locationError && <HelperText style={styles.error} type="error">{locationError}</HelperText>}
          <StyledText style={styles.label}>Title</StyledText>
          <TextInput
            style={[
              styles.textInput,
              {
                color:
                  colorScheme === "dark" ? Colors.dark.text : Colors.light.text,
              },
            ]}
            onChangeText={onTitleChange}
            value={titleValue}
          />
          {titleError && <HelperText style={[styles.error, { marginTop: -15 }]} type="error">{titleError}</HelperText>}
          <StyledText style={styles.label}>Description</StyledText>
          <TextInput
            style={[
              styles.textInput,
              {
                color:
                  colorScheme === "dark" ? Colors.dark.text : Colors.light.text,
              },
            ]}
            onChangeText={onDescriptionChange}
            value={descriptionValue}
          />
          <View style={styles.dateTimeButtonsContainer}>
            <View>
              <Button
                buttonColor={
                  colorScheme === "dark"
                    ? Colors.dark.background
                    : Colors.light.background
                }
                icon="calendar-edit"
                mode="text"
                onPress={onShowDatePicker}
                textColor={
                  colorScheme === "dark" ? Colors.dark.text : Colors.light.text
                }
              >
                Pick date
              </Button>
            </View>
            <View>
              <Button
                buttonColor={
                  colorScheme === "dark"
                    ? Colors.dark.background
                    : Colors.light.background
                }
                icon="clock-outline"
                mode="text"
                onPress={onShowTimePicker}
                textColor={
                  colorScheme === "dark" ? Colors.dark.text : Colors.light.text
                }
              >
                Pick time
              </Button>
            </View>
          </View>
          {showDatepicker && (
            <DateTimePicker
              display="spinner"
              is24Hour={true}
              maximumDate={
                new Date(new Date().setFullYear(new Date().getFullYear() + 1))
              }
              minimumDate={new Date()}
              mode={dateTimeMode}
              onChange={onDateTimeChange}
              testID="dateTimePicker"
              textColor={
                colorScheme === "dark" ? Colors.dark.text : Colors.light.text
              }
              value={selectedDate || new Date()}
            />
          )}
          {selectedDate &&
            <View style={styles.centered}>
              <StyledText>Date: {new Date(selectedDate).toLocaleDateString()}</StyledText>
              <StyledText>Time: {new Date(selectedDate).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}</StyledText>
            </View>
          }
          {dateTimeError && <HelperText style={[styles.error, { marginTop: -30 }]} type="error">{dateTimeError}</HelperText>}
          <SelectImage imageUrlStorageFromChild={setImageUrlStorage} />
          <Button
            buttonColor={
              colorScheme === "dark"
                ? Colors.dark.text
                : Colors.light.text
            }
            disabled={!titleValue.trim() || !selectedDate || selectedLocation.latitude === 0 || selectedLocation.longitude === 0}
            icon="plus-box"
            mode={!titleValue.trim() || !selectedDate || selectedLocation.latitude === 0 || selectedLocation.longitude === 0 ? "contained" : "text"}
            onPress={addEventHandler}
            style={[styles.addEventButton, { borderColor: colorScheme === "dark" ? "#ffffff" : "#000000" },]}
            textColor={
              colorScheme === "dark" ? Colors.dark.background : Colors.light.background
            }
          >
            Add Event
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  addEventButton: {
    borderRadius: 50,
    marginBottom: 50,
  },
  centered: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  dateTimeButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 20,
  },
  form: {
    marginHorizontal: 30,
  },
  label: {
    fontSize: 18,
    marginBottom: 15,
  },
  map: {
    height: Dimensions.get("window").height / 2,
    width: Dimensions.get("window").width,
  },
  screen: {
    flex: 1,
  },
  textInput: {
    borderBottomColor: "#ccc",
    borderBottomWidth: 1,
    marginBottom: 15,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  error: {
    color: "red",
    marginBottom: 20,
  },
});
