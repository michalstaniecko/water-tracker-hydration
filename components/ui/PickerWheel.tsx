import { useCallback, useMemo } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Text,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";

// TODO: Replace with your own initial value
const ITEM_HEIGHT = 50;
const ITEMS_OFFSET = 2;

type PickerWheelOption = {
  key?: string;
  label: string;
  value: string;
};

type PickerWheelProps = {
  value?: string;
  onValueChange?: (value: string) => void;
  options: PickerWheelOption[];
};

type PickerWheelItemProps = {
  children: string;
  scroll: SharedValue<number>;
  index: number;
};

const PickerWheelItem = ({ children, scroll, index }: PickerWheelItemProps) => {
  // TODO: Replace with your own initial value
  const inputRange = [
    (index - 4) * ITEM_HEIGHT,
    (index - 3) * ITEM_HEIGHT,
    (index - 2) * ITEM_HEIGHT,
    (index - 1) * ITEM_HEIGHT,
    index * ITEM_HEIGHT,
  ];
  const opacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      scroll.value,
      inputRange,
      [0.1, 0.4, 1, 0.4, 0.1],
      Extrapolation.EXTEND,
    ),
  }));
  const scale = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          scroll.value,
          inputRange,
          [0.8, 0.9, 1, 0.9, 0.8],
          "clamp",
        ),
      },
    ],
  }));
  return (
    <Animated.View style={[scale, opacity, { height: ITEM_HEIGHT }]}>
      <Text
        className="text-gray-900 dark:text-gray-100"
        style={{ padding: 10, fontSize: 18, textAlign: "center" }}
      >
        {children}
      </Text>
    </Animated.View>
  );
};

const PickerWheel = ({
  value: initValue,
  onValueChange,
  options: data,
}: PickerWheelProps) => {
  const initialOffset = useMemo<number>(() => {
    if (!initValue || !data.length) {
      return 0;
    }
    const initIndex = data.findIndex((d) => d.value === initValue);
    return initIndex !== -1 ? initIndex * ITEM_HEIGHT : 0;
    // The initial offset is computed once, on mount; later prop changes must not jump the wheel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animatedRef = useAnimatedRef<Animated.FlatList<Animated.View>>();
  const scroll = useSharedValue<number>(initialOffset);

  const paddedData = [
    ...Array(ITEMS_OFFSET).fill(null),
    ...data,
    ...Array(ITEMS_OFFSET).fill(null),
  ];

  const onMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / ITEM_HEIGHT);
    const item = data[index];
    if (item) {
      onValueChange?.(item.value);
    }
  };

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scroll.value = event.contentOffset.y;
    },
  });

  const renderItem = useCallback(
    (item: { label: string }, index: number) => {
      return (
        <PickerWheelItem scroll={scroll} index={index}>
          {item?.label ?? ""}
        </PickerWheelItem>
      );
    },
    [scroll],
  );

  return (
    <Animated.FlatList
      onScroll={scrollHandler}
      ref={animatedRef}
      getItemLayout={(_, index) => ({
        length: ITEM_HEIGHT,
        offset: ITEM_HEIGHT * index,
        index,
      })}
      initialScrollIndex={Math.floor(initialOffset / ITEM_HEIGHT)}
      onMomentumScrollEnd={onMomentumScrollEnd}
      showsVerticalScrollIndicator={false}
      bounces={true}
      decelerationRate={"normal"}
      snapToInterval={ITEM_HEIGHT}
      style={{ height: ITEM_HEIGHT * (ITEMS_OFFSET * 2 + 1) }}
      data={paddedData}
      scrollEventThrottle={16}
      renderItem={({ item, index }) => renderItem(item, index)}
    />
  );
};

export default PickerWheel;
