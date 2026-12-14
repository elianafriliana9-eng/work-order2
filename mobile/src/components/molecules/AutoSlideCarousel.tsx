import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { COLORS } from "@/theme/tokens";

interface AutoSlideCarouselProps<T> {
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  cardWidth: number;
  gap?: number;
  horizontalPadding?: number;
  intervalMs?: number;
  autoPlay?: boolean;
}

export function AutoSlideCarousel<T>({
  data,
  keyExtractor,
  renderItem,
  cardWidth,
  gap = 12,
  horizontalPadding = 16,
  intervalMs = 4000,
  autoPlay = true,
}: AutoSlideCarouselProps<T>) {
  const listRef = useRef<FlatList<T>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isDraggingRef = useRef(false);

  const snapInterval = cardWidth + gap;

  useEffect(() => {
    if (!autoPlay || data.length <= 1) return;

    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % data.length;
        listRef.current?.scrollToOffset({
          offset: next * snapInterval,
          animated: true,
        });
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [autoPlay, data.length, intervalMs, snapInterval]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / snapInterval);
    setActiveIndex(Math.max(0, Math.min(index, data.length - 1)));
  };

  if (data.length === 0) return null;

  return (
    <View>
      <FlatList
        ref={listRef}
        data={data}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={keyExtractor}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          gap,
        }}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        getItemLayout={(_d, index) => ({
          length: snapInterval,
          offset: snapInterval * index,
          index,
        })}
        renderItem={({ item, index }) => (
          <View style={{ width: cardWidth }}>{renderItem(item, index)}</View>
        )}
      />

      {data.length > 1 && (
        <View style={styles.dotsRow}>
          {data.map((item, idx) => (
            <View
              key={keyExtractor(item, idx)}
              style={[
                styles.dot,
                idx === activeIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  dot: {
    height: 6,
    borderRadius: 99,
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.navy,
  },
  dotInactive: {
    width: 6,
    backgroundColor: "#d4d4d8",
  },
});
