import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

// A platform with its own font uses it for the themed widgets too.
const useHasCustomFont = () => {
  const { data: appConfiguration } = useAppConfiguration();
  return !!appConfiguration?.data.attributes.style?.customFontName;
};

export default useHasCustomFont;
