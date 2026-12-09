import { saveUserSettings, setUserProfile, userSettings } from "@/globals/userSettings";
import runAccessibility from "./runAccessibility";
import toggleScreenReader from "./toggleScreenReader";
import { syncMenuState } from "./renderMenu";

export default function reset() {
    const screenReaderEnabled = userSettings?.states?.['screen-reader']

    setUserProfile('', {});
    syncMenuState();
    runAccessibility();

    if(screenReaderEnabled) {
        toggleScreenReader(false);
    }
}