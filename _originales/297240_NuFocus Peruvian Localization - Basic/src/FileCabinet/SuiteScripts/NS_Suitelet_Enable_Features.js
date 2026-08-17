/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */

define(['N/ui/serverWidget', 'N/runtime', 'N/search', 'N/redirect', 'N/task'],
  function(ui, runtime, search, redirect, task) {

    function onRequest(context) {
      if (context.request.method === 'GET') {

        var userObj = runtime.getCurrentUser();
        var language = userObj.getPreference({
          name: "LANGUAGE"
        });
        var language = language.substring(0, 2);

        var form = ui.createForm({
          title: 'NuFocus - Configuraciones Iniciales'
        });

        // Lectura de parametros
        var filterSubsidiary = context.request.parameters.custscript_ns_feature_subsidiary;

        var filtros = new Array();
        filtros[0] = search.createFilter({
          name: 'isinactive',
          operator: 'is',
          values: ['F']
        });
        var searchFeatures = search.create({
          type: "customrecord_ns_features",
          filters: filtros,
          columns: ['internalId', 'name', 'custrecord_ns_feature_group', 'custrecord_feature_state']
        });
        var resultSearchFeatures = searchFeatures.run().getRange({
          start: 0,
          end: 1000
        });

        if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {

          var groupSubsidiary = form.addFieldGroup({
            id: 'group_subsidiary',
            label: "Localización"
          });
          var field_subsidiary = form.addField({
            id: 'custpage_subsidiary',
            type: ui.FieldType.SELECT,
            source: 'subsidiary',
            label: "Subsidiaria",
            container: 'group_subsidiary'
          });
          field_subsidiary.isMandatory = true;

          if (filterSubsidiary != '' && filterSubsidiary != null) {
            field_subsidiary.defaultValue = filterSubsidiary;
          }

          var filtrosGroups = new Array();
          filtrosGroups[0] = search.createFilter({
            name: 'isinactive',
            operator: 'is',
            values: ['F']
          });
          var searchFeatureGroups = search.create({
            type: "customlist_ns_feature_groups",
            filters: filtrosGroups,
            columns: ['internalId', 'name']
          });
          var resultSearchGroups = searchFeatureGroups.run().getRange({
            start: 0,
            end: 100
          });

          if (resultSearchGroups.length != null && resultSearchGroups.length > 0) {
            for (var i = 0; i < resultSearchGroups.length; i++) {
              var nameGroup = resultSearchGroups[i].getValue({
                name: 'name'
              });
              var idGroup = resultSearchGroups[i].getValue({
                name: 'internalId'
              });
              var groupEntity = form.addFieldGroup({
                id: 'group_' + idGroup,
                label: nameGroup
              });

              for (var j = 0; j < resultSearchFeatures.length; j++) {
                var groupFeature = resultSearchFeatures[j].getValue({
                  name: 'custrecord_ns_feature_group'
                });
                if (idGroup == groupFeature) {
                  var idFeature = resultSearchFeatures[j].getValue({
                    name: 'internalId'
                  });
                  var nameFeature = resultSearchFeatures[j].getValue({
                    name: 'name'
                  });
                  var field1 = form.addField({
                    id: 'field_' + idFeature,
                    type: ui.FieldType.CHECKBOX,
                    label: nameFeature,
                    container: 'group_' + idGroup
                  });
                }
              }
            }
          }

          form.addSubmitButton({
            label: 'Save'
          });
        } else {

          var msjHtml = '';

          if (language == 'es') {
            msjHtml = "<p style='font-size:20px; font-weight: 500; padding-top: 16px;'>No hay Features configurados.</p>";
          } else {
            msjHtml = "<p style='font-size:20px; font-weight: 500; padding-top: 16px;'>There aren't configured features.</p>";
          }

          form.addField({
            id: 'custpage_text',
            type: ui.FieldType.INLINEHTML,
            label: '_'
          }).defaultValue = msjHtml;
        }

        context.response.writePage(form);
        form.clientScriptModulePath = "./NS_Client_Enable_Features.js";

      } else {

        var subsidiary = context.request.parameters.custpage_subsidiary;
        redirect.toSuitelet({
          scriptId: 'customscript_ns_suitelet_enable_feature',
          deploymentId: 'customdeploy_ns_suitelet_enable_feature',
          parameters: {
            custscript_ns_feature_subsidiary: subsidiary
          }
        });
      }
    }

    return {
      onRequest: onRequest
    };


  });
