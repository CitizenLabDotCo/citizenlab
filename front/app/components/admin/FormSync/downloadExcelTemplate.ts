import { saveAs } from 'file-saver';

import { API_PATH } from 'containers/App/constants';

import { requestBlob } from 'utils/requestBlob';

// The spreadsheet to fill in for importing a phase's responses.
const downloadExcelTemplate = async (phaseId: string) => {
  const blob = await requestBlob(
    `${API_PATH}/phases/${phaseId}/importer/export_form/idea/xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  saveAs(blob, 'example.xlsx');
};

export default downloadExcelTemplate;
