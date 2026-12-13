import { Image, Pressable } from 'react-native';

export type SNSwitchProps = {
  value: boolean;
  onToggle: (value: boolean) => void;
};

export default function SNSwitch({
  value,
  onToggle,
}: SNSwitchProps): React.JSX.Element {
  const imgOff = require('../assets/switch_off.png');
  const imgOn = require('../assets/switch_on.png');

  return (
    <Pressable onPress={() => onToggle(!value)}>
      <Image
        source={value ? imgOn : imgOff}
        style={{ width: 60, height: 33 }}
      />
    </Pressable>
  );
}
