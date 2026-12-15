import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Marker } from "react-native-maps";

type ClusterGeometry = {
  coordinates: number[];
};

type ClusterProperties = {
  point_count: number;
};

type Props = {
  clusterColor: string;
  clusterFontFamily?: string;
  clusterTextColor: string;
  geometry: ClusterGeometry;
  onPress: () => void;
  properties: ClusterProperties;
};

function markerSize(points: number): { width: number; height: number; size: number; fontSize: number } {
  if (points >= 50) {
    return { width: 84, height: 84, size: 64, fontSize: 20 };
  }
  if (points >= 25) {
    return { width: 78, height: 78, size: 58, fontSize: 19 };
  }
  if (points >= 15) {
    return { width: 72, height: 72, size: 54, fontSize: 18 };
  }
  if (points >= 10) {
    return { width: 66, height: 66, size: 50, fontSize: 17 };
  }
  if (points >= 8) {
    return { width: 60, height: 60, size: 46, fontSize: 17 };
  }
  if (points >= 4) {
    return { width: 54, height: 54, size: 40, fontSize: 16 };
  }
  return { width: 48, height: 48, size: 36, fontSize: 15 };
}

/**
 * Cluster bubbles are custom marker views. A real phone is slower than the
 * simulator, so stopping tracking on a timer froze an empty bitmap and the
 * bubble never appeared. Tracking stays on until the bubble has laid out,
 * then stops so later pages do not wipe it.
 */
export default function EventClusterMarker({
  clusterColor,
  clusterFontFamily,
  clusterTextColor,
  geometry,
  onPress,
  properties,
}: Props) {
  const points: number = properties.point_count;
  const longitude: number = geometry.coordinates[0];
  const latitude: number = geometry.coordinates[1];
  const { width, height, fontSize, size } = markerSize(points);
  const [tracksViewChanges, setTracksViewChanges] = useState<boolean>(true);
  const hideTracking: React.MutableRefObject<ReturnType<typeof setTimeout> | null> =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTracksViewChanges(true);
    return () => {
      if (hideTracking.current) {
        clearTimeout(hideTracking.current);
      }
    };
    // The count is the only thing the snapshot must refresh. Updating on
    // every coordinate change turned tracking back on for every bubble when
    // a large page arrived, which is what ran the phone out of memory.
  }, [points]);

  const onBubbleLayout = () => {
    if (hideTracking.current) {
      clearTimeout(hideTracking.current);
    }
    hideTracking.current = setTimeout(() => {
      setTracksViewChanges(false);
    }, 300);
  };

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return (
    <Marker
      coordinate={{
        longitude,
        latitude,
      }}
      onPress={(event) => {
        // iOS delivers the tap to the map as well, which cancels the spider.
        (event as { stopPropagation?: () => void })?.stopPropagation?.();
        onPress();
      }}
      style={{ zIndex: points + 1 }}
      tracksViewChanges={Platform.OS === "ios" || tracksViewChanges}
    >
      <View onLayout={onBubbleLayout} style={[styles.container, { width, height }]}>
        <View
          style={[
            styles.wrapper,
            {
              backgroundColor: clusterColor,
              width,
              height,
              borderRadius: width / 2,
            },
          ]}
        />
        <View
          style={[
            styles.cluster,
            {
              backgroundColor: clusterColor,
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
        >
          <Text
            style={[
              styles.text,
              {
                color: clusterTextColor,
                fontSize,
                fontFamily: clusterFontFamily,
              },
            ]}
          >
            {points}
          </Text>
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  cluster: {
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
    zIndex: 1,
  },
  container: {
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
  },
  text: {
    fontWeight: "bold",
  },
  wrapper: {
    opacity: 0.5,
    position: "absolute",
    zIndex: 0,
  },
});
