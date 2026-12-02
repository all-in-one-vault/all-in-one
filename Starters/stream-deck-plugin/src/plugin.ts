import streamDeck from "@elgato/streamdeck";
import { FocusTimer } from "./actions/focus-timer";

streamDeck.logger.setLevel("info");
streamDeck.actions.registerAction(new FocusTimer());
await streamDeck.connect();
