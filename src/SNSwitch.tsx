import {Image, Pressable} from 'react-native';

export type SNSwitchProps = {
  value: boolean;
  onToggle: (value: boolean) => void;
};

      // <Image source={value ? imgOn : imgOff} style={{height: 50, width: 30}} />
export default function SNSwitch({
  value,
  onToggle,
}: SNSwitchProps): React.JSX.Element {
  const imgOff = require('../assets/switch_off.png');
  const imgOn = require('../assets/switch_on.png');

  return (
    <Pressable onPress={() => onToggle(!value)}>
      <Image source={value ? imgOn : imgOff} style={{height: 65, width: 118}} />
    </Pressable>
  );
}
