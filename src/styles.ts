import { StyleSheet } from "react-native";

export default StyleSheet.create({
  listItem: {
    marginLeft: 20,
    marginRight: 20,
    paddingTop: 30,
    paddingBottom: 30,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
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
