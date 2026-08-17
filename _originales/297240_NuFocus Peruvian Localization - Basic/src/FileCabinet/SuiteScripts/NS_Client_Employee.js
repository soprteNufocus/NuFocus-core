/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(['./NS.Automatizacion.Entidades/NS_Library_Client.Entity.js', 'N/currentRecord'],
  function (EntityClientOperations, currentRecord) {
	var tipo = '';

    function pageInit(scriptContext) {
		tipo = scriptContext.mode;
    }

    function executeValidationEntity() {

      try {
        EntityClientOperations.validateAndUpdateEmploye(currentRecord.get());
      } catch (err) {
        console.error(err);
        alert('System Error, check the consolse')
      }
    }


    function validateField(scriptContext) {
      var status = true;
      var currentField = scriptContext.fieldId;
      if (tipo == 'create') {
        if (currentField == 'subsidiary') {
        var value = scriptContext.currentRecord.getValue('subsidiary');
        var search = window.location.search;
        var params = new URLSearchParams(search);
        params.set('subsidiary', value);
        search = params.toString();
        var path = window.location.pathname + "?" + search;
        setWindowChanged(window, false);
        window.location.href = path;
      }
      }
      return status;
    }

    return {
      pageInit: pageInit,
      executeValidationEntity: executeValidationEntity,
      validateField: validateField
    };

  });
