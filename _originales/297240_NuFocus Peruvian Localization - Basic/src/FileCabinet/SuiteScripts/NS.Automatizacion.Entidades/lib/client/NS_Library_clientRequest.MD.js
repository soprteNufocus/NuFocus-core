/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */


define(['N/url','N/runtime'],

  function (url,runtime) {

    var scriptMiddleDefinition = {
      scriptId: 'customscript_nf_suitelet_mid_entity_op',
      deploymentId: 'customdeploy_nf_suitelet_mid_entity_op'
    }


    function createClientRequest(operation, input) {

      var request = new XMLHttpRequest();
      request.open('POST', url.resolveScript(scriptMiddleDefinition), false);

      request.setRequestHeader('nf-action', operation);
      request.send(JSON.stringify(input))

      var response = request.response;

      return JSON.parse(response);

    }

      function isLocationPeru(subsidiary) {
      // FEATURE DE SUBSIDIARIA
      var featureSubsidiary = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES"
       });
      console.log('featureSubsidiary MD: '+featureSubsidiary)
      if (featureSubsidiary || featureSubsidiary == 'T') {
        return createClientRequest('checkSubsidiaryPeru', { subsidiary: subsidiary });
      } else {
        return { success: true };
      }
      
      }

    

    function isFeatureNumberEnabled(subsidiary) {
      return createClientRequest('isFeatureNumberEnabled', { subsidiary: subsidiary });
    }

    function documentIsExist(input) {
      return createClientRequest('checkDocumentIfExist', input);
    }

    function ApiMigoVerDNI(dni) {
      return createClientRequest('MigoApi.dni', { dni: dni })
    }

    function ApiMigoVerRUC(ruc) {
      return createClientRequest('MigoApi.ruc', { ruc: ruc })
    }


    return {
      isFeatureNumberEnabled: isFeatureNumberEnabled,
      isLocationPeru: isLocationPeru,
      documentIsExist: documentIsExist,
      ApiMigo: {
        verDNI: ApiMigoVerDNI,
        verRUC: ApiMigoVerRUC
      }
    }

  });
