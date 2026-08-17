/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N/error',
  'N/log',
  'N/runtime'
],

  function (
    error,
    log,
    runtime
  ) {


    var header = {
      "en": 1,
      "es": 2,
    };

    var metadata = [
      ['message_error_validation_1', "The legal document number size is incorrect, it must be ", "El tamaño del numero documento legal es incorrecto, debe ser "],
      ['message_error_validation_2', "The format of the legal document number is incorrect.", "El numero documento legal tiene un formato incorrecto."],
      ['message_error_validation_3', "The legal document number does not exist.", "No existe el numero de documento legal"],
      ['message_error_validation_4', "The legal document number is already registred.", "El Numero de documento legal ya esta registrado"],
      ['message_error_validation_5', "The feature is disabled (Validacion RUC)\nSetup > NuFocus - Pe Setup > NS - PE Enable Feature.", "El feature esta desactivado (Validacion RUC)\nSetup > NuFocus - Pe Setup > NS - PE Enable Feature"],
      ['message_error_validation_6', "One of the following fields are empty:", "Uno de los siguientes campos esta vacio:"],
      ['message_error_validation_7', "The subsidiary is not from Peru", "La Subsidiaria no es de Peru"],
      ['message_error_validation_8', "The Legal document has not validations.", "El documento legal no tiene validaciones"],
      ['message_confirm_validation_1', 'Loaded Data', 'Datos Cargados'],
      ['message_confirm_validation_2', 'The update entities process has started.', 'El proceso de actualizacion de entidades a iniciado.'],
      ['nf_suitelet_title_taxnumber', 'NF - Update Entities (Legal Number)', 'NF - Actualizar Entidades (Numero Legal)'],
      ['nf_suitelet_group_criteria', 'Criteria', 'Criterios'],
      ['nf_suitelet_field_subsidiary', 'Subsidiary', 'Subsidiaria'],
      ['nf_suitelet_field_entity', 'Entity', 'Entidad'],
      ['nf_suitelet_field_doctype', 'Legal Document Type', 'Tipo de Documento Legal'],
      ['nf_suitelet_button_submit', 'Update Records', 'Actualizar Registros'],
      ['nf_suitelet_button_back', 'Back', 'Volver'],
      ['nf_suitelet_table_log', 'Logs', 'Registros'],
      ['nf_suitelet_col_number', '#', '#'],
      ['nf_suitelet_col_entity', 'Entity', 'Entidad'],
      ['nf_suitelet_col_subsidiary', 'Subsidiary', 'Subsidaria'],
      ['nf_suitelet_col_user', 'User', 'Usuario'],
      ['nf_suitelet_col_startdate', 'Start Date', 'Fecha de Inicio'],
      ['nf_suitelet_col_enddate', 'End Date', 'Fecha de Fin'],
      ['nf_suitelet_col_status', 'Status', 'Estado'],
      ['nf_suitelet_col_doctype', 'Document Type', 'Tipo de Documento'],
      ['nf_suitelet_col_summary', 'Resumen', 'Summary'],
      ['nf_button_validate_entity', 'NS | Validate Entity', 'NS | Validar Entidad'],
      ['nf_suitelet_col_download', 'Download', 'Descargar']
    ]

    function DAO() {
      var language = runtime.getCurrentUser().getPreference('language').substring(0, 2);
      var pos = header[language] ? header[language] : 1;
      var jsonColumns = {};
      for (var i = 0; i < metadata.length; i++) {
        var row = metadata[i];
        jsonColumns[row[0]] = row[pos];
      }
      this.language = language;
      this.columns = jsonColumns;
    }

    DAO.prototype.get = function (id) {
      if (this.columns[id]) {
        return this.columns[id];
      } {
        return "Undefined";
      }
    }

    return {
      open: function (type) {
        return new DAO();
      }

    }
  });
