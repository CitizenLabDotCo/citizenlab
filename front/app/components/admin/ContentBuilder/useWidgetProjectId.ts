import useWidgetPageScope from './useWidgetPageScope';

// The project a widget's page belongs to, if any. Undefined while it is being looked up.
const useWidgetProjectId = () => {
  const scope = useWidgetPageScope();
  return scope.type === 'project' ? scope.id : undefined;
};

export default useWidgetProjectId;
