import React, { useRef, useState } from "react";
import {
  ColorSchemeName,
  Image,
  ImageSourcePropType,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { Button } from "react-native-paper";
import { Callout, Marker } from "react-native-maps";
import { MaterialIcons } from "@expo/vector-icons";

import Colors from "../constants/Colors";
import StyledText from "./StyledText";
import { Event } from "../interfaces/event";

const PLACEHOLDER: ImageSourcePropType = require("../assets/images/no-image.jpeg");

type Coordinate = {
  latitude: number;
  longitude: number;
};

type Props = {
  colorScheme: ColorSchemeName;
  coordinate: Coordinate;
  event: Event;
  onSave: (event: Event) => void;
};

function photoSource(imageUrl: string, failed: boolean): ImageSourcePropType {
  if (failed || typeof imageUrl !== "string") {
    return PLACEHOLDER;
  }
  const trimmed = imageUrl.trim();
  if (!trimmed) {
    return PLACEHOLDER;
  }
  const uri = trimmed.startsWith("//") ? `https:${trimmed}` : trimmed;
  if (!/^https?:\/\//i.test(uri)) {
    return PLACEHOLDER;
  }
  return { uri };
}

/**
 * The callout is drawn once. A remote photo is still loading at that moment,
 * so both platforms kept a blank image. Tracking stays on until the photo
 * has painted, then stops.
 */
export default function EventMapMarker({ colorScheme, coordinate, event, onSave }: Props) {
  const markerRef = useRef<any>(null);
  const [failed, setFailed] = useState<boolean>(false);
  const [tracksInfoWindowChanges, setTracksInfoWindowChanges] = useState<boolean>(true);
  const markerImage = event.isUserEvent
    ? require("../assets/images/icon-map-user-event.png")
    : require("../assets/images/icon-map-tamotam-event.png");
  const textColor = colorScheme === "dark" ? Colors.dark.text : Colors.light.text;
  const backgroundColor = colorScheme === "dark" ? Colors.dark.background : Colors.light.background;

  const onPhotoReady = () => {
    markerRef.current?.redraw?.();
    setTimeout(() => setTracksInfoWindowChanges(false), 200);
  };

  return (
    <Marker
      coordinate={{
        latitude: Number.isFinite(Number(coordinate.latitude))
          ? Number(coordinate.latitude)
          : 32.2332,
        longitude: Number.isFinite(Number(coordinate.longitude))
          ? Number(coordinate.longitude)
          : 5.213,
      }}
      icon={markerImage}
      image={markerImage}
      onCalloutPress={() => onSave(event)}
      ref={markerRef}
      tracksInfoWindowChanges={tracksInfoWindowChanges}
      tracksViewChanges={Platform.OS === "ios"}
    >
      <Callout
        onPress={() => onSave(event)}
        style={[
          styles.locationButtonCallout,
          {
            backgroundColor,
            borderColor: textColor,
            shadowColor: textColor,
          },
        ]}
        tooltip
      >
        <StyledText style={styles.title}>
          {event.title ? event.title : "No information about title."}
        </StyledText>
        <View style={styles.imageFrame}>
          <Image
            onError={() => {
              setFailed(true);
              onPhotoReady();
            }}
            onLoad={onPhotoReady}
            resizeMode="cover"
            source={photoSource(event.imageUrl, failed)}
            style={styles.eventImage}
          />
        </View>
        <StyledText style={styles.description}>
          {event.description ? event.description : "No information about description."}
        </StyledText>
        <StyledText style={styles.description}>
          🗓️{" "}
          {new Date(event.date) instanceof Date
            ? new Date(event.date).toLocaleDateString()
            : "No information"}
        </StyledText>
        <StyledText style={styles.description}>
          🕒{" "}
          {new Date(event.date) instanceof Date
            ? new Date(event.date).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "No information"}
        </StyledText>
        {Platform.OS === "android" ? (
          <StyledText
            style={[
              styles.saveButtonAndroid,
              {
                backgroundColor: textColor,
                color: backgroundColor,
              },
            ]}
          >
            <MaterialIcons color={backgroundColor} name="check-circle-outline" size={44} /> SAVE
          </StyledText>
        ) : (
          <Button
            buttonColor={textColor}
            icon="check-circle-outline"
            labelStyle={{ fontSize: 16 }}
            mode="contained"
            textColor={backgroundColor}
          >
            Save
          </Button>
        )}
      </Callout>
    </Marker>
  );
}

const styles = StyleSheet.create({
  description: {
    fontSize: 14,
    textAlign: "justify",
  },
  eventImage: {
    height: 140,
    width: Platform.OS === "android" ? 310 : 250,
  },
  imageFrame: {
    alignItems: "center",
    height: 140,
    justifyContent: "center",
    marginVertical: 8,
    overflow: "hidden",
  },
  locationButtonCallout: {
    borderRadius: 10,
    borderWidth: 1,
    height: Platform.OS === "android" ? 400 : 340,
    padding: 10,
    shadowRadius: 15,
    width: Platform.OS === "android" ? 350 : 290,
  },
  saveButtonAndroid: {
    fontSize: 20,
    textAlign: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
});
