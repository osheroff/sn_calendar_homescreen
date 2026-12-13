import React, { useContext, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-qr-code';
import {
  DeviceCodeResponse,
  fetchDeviceCode,
  fetchToken,
  TokenContext,
} from './google';
import { getPermissions } from './util';

type DeviceAuthBodyProps = {
  isLoading: boolean;
  refreshToken?: string;
  deviceResponse?: DeviceCodeResponse;
  doLogin: () => void;
};
// 10 minutes
const POLL_AUTH_TIMEOUT = 10 * 60 * 1000;

function DeviceAuthBody({
  isLoading,
  refreshToken,
  deviceResponse,
  doLogin,
}: DeviceAuthBodyProps) {
  if (refreshToken) {
    return <Text>{refreshToken}</Text>;
  } else if (deviceResponse === undefined) {
    return (
      <TouchableOpacity onPress={doLogin} style={styles.button}>
        <Text style={styles.buttonText}>
          {isLoading ? '...' : 'Login to Google Calendar'}
        </Text>
      </TouchableOpacity>
    );
  } else {
    return (
      <>
        <Text style={styles.headerText}>Login with this QR</Text>
        <QRCode value={deviceResponse.verification_url} />
        <Text style={styles.headerText}>Code: {deviceResponse.user_code}</Text>
      </>
    );
  }
}

type DeviceAuthProps = {
  onLogin: () => void;
};

export default function DeviceAuth({
  onLogin,
}: DeviceAuthProps): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();

  const [deviceResponse, setDeviceResponse] = useState<DeviceCodeResponse>();

  const { refreshToken, afterLogin } = useContext(TokenContext);

  const onError = (error: string) => {
    setDeviceResponse(undefined);
    console.log(error);
    setError(error);
  };

  const pollForToken = async (
    firstPoll: number,
    deviceResponse: DeviceCodeResponse,
  ) => {
    if (deviceResponse === undefined) {
      return;
    }

    if (Date.now() - firstPoll > POLL_AUTH_TIMEOUT) {
      setError('Timed out waiting for login');
      setDeviceResponse(undefined);
      return;
    }

    const response = await fetchToken(undefined, deviceResponse?.device_code);

    if (response.isError) {
      if (response.error == 'authorization_pending') {
        setTimeout(
          () => pollForToken(firstPoll, deviceResponse),
          deviceResponse.interval * 1000,
        );
      } else {
        onError(response.error);
      }
    } else {
      afterLogin(
        response.access_token,
        response.refresh_token,
        response.expires_in,
      );
      setDeviceResponse(undefined);
      onLogin();
    }
  };

  const doLogin = async () => {
    const permissions = await getPermissions();
    if (!permissions) {
      return;
    }

    setIsLoading(true);
    setError(undefined);
    setDeviceResponse(undefined);

    const response = await fetchDeviceCode();
    if (response.isError) {
      onError(response.error);
    } else {
      setDeviceResponse(response);
      pollForToken(Date.now(), response);
    }

    setIsLoading(false);
  };

  return (
    <View style={{ padding: 16, height: '33%', alignItems: 'center' }}>
      <DeviceAuthBody
        isLoading={isLoading}
        doLogin={doLogin}
        deviceResponse={deviceResponse}
        refreshToken={refreshToken}
      />
      <Text style={styles.errorText}>{error}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerText: {
    fontSize: 40,
    margin: 20,
  },
  button: {
    height: 100,
    width: 500,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#666',
    borderRadius: 10,
  },
  buttonText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  errorText: {
    marginTop: 30,
    fontSize: 30,
  },
});
