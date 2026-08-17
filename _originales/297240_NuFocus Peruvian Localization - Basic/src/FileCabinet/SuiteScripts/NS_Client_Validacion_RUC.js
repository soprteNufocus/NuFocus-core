/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/log', 'N/runtime', 'N/record', 'N/search', './NS.Automatizacion.Entidades/NS_Library_Client.Entity.js', 'N/currentRecord', 'N/ui/dialog'],

  function (log, runtime, record, search, EntityClientOperations, currentRecord, dialog) {
    var tipo = '';
    function pageInit(scriptContext) {
      tipo = scriptContext.mode;
    }
    function validateField(scriptContext) {
      var status = true;
      var currentField = scriptContext.fieldId;
      var currentSubList = scriptContext.sublistId;
      if (tipo == 'create') {
        if (currentField == 'subsidiary' && !currentSubList) {
          var parent = scriptContext.currentRecord.getValue('parent');
          var value = scriptContext.currentRecord.getValue('subsidiary');

          if (value && value != window['_initSubsidiary']) {
            var uri_search = window.location.search;
            var params = new URLSearchParams(uri_search);
            params.set('subsidiary', value);
            if (parent)
              params.set('parent', parent);
            uri_search = params.toString();
            var path = window.location.pathname + "?" + uri_search;
            setWindowChanged(window, false);
            window.location.href = path;
          }
        }
      }
      return status;
    }

    function executeValidationEntity() {
      try {
        if (currentRecord.get().type == 'vendor') {
          EntityClientOperations.validateAndUpdateVendor(currentRecord.get());
        }

        if (currentRecord.get().type == 'customer' || currentRecord.get().type == 'lead'||currentRecord.get().type == 'prospect') {
          EntityClientOperations.validateAndUpdateCustomer(currentRecord.get());
        }
      } catch (err) {
        console.error(err);
        alert('System Error, check the console');
      }

    }

    return {
      pageInit: pageInit,
      validateField: validateField,
      executeValidationEntity: executeValidationEntity
    };
  });
