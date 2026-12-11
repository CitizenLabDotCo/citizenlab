import { MessageDescriptor } from 'react-intl';
import { Multiloc } from 'typings';

import useAppConfigurationLocales, {
  createMultiloc,
} from 'hooks/useAppConfigurationLocales';

import useFormatMessageWithLocale from 'utils/cl-intl/useFormatMessageWithLocale';

// A message in every platform language, for the copy a widget is prefilled with. Null until
// the languages and messages are ready: a dragged widget keeps the props it had when the
// toolbox rendered, so the toolbox waits for it.
const useMessageMultiloc = () => {
  const formatMessageWithLocale = useFormatMessageWithLocale();
  const appConfigurationLocales = useAppConfigurationLocales();

  if (!appConfigurationLocales || !formatMessageWithLocale) return null;

  return (message: MessageDescriptor): Multiloc =>
    createMultiloc(appConfigurationLocales, (locale) =>
      formatMessageWithLocale(locale, message)
    );
};

export default useMessageMultiloc;
