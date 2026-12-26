import { Redirect } from "expo-router";

/** The place of the Record button in Apple's tab bar. That button opens the recorder, so nobody ever stays here. */
export default function Note() { return <Redirect href="/home" />; }
