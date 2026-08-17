/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

/*
  10/09/2022 (Richard Galvez)
  -< Add the "CheckReport" Action, it check if a report has its enabled flow.
*/

define([
  'N/runtime',
  './lib/client/NS_Library_clientRequest.MD',
  './lib/ui/NS_Library_DAO',
  './lib/wrap/NS_Library_LegalDocument'
],

  function (
    runtime,
    clientRequest,
    DAO,
    Document
  ) {

    var daoContext = null;

    var errorCodeMessages = {
      'size': 'message_error_validation_1',
      'format': 'message_error_validation_2',
      'exist': 'message_error_validation_3',
    }


    function setCacheTaxNumber(number) {
      window["__cacheTaxNumber"] = number;
    }

    function getCacheTaxNumber() {
      return window["__cacheTaxNumber"];
    }

    function init() {
      if (!daoContext) {
        daoContext = DAO.open();
      }
    }

    function clearFields(currentRecord, arrayFields) {
      for (var i = 0; i < arrayFields.length; i++) {
        var field = currentRecord.getField(arrayFields[i]);
        if (field.type == 'checkbox') {
          currentRecord.setValue(arrayFields[i], false);
        } else {
          currentRecord.setValue(arrayFields[i], '');
        }
      }
    }

    function validateAndUpdateEmploye(currentRecord) {

      init();

      var finalStatus = true;

      var docType = currentRecord.getValue('custentity_ns_doc_type_iden');
      var number = currentRecord.getValue('socialsecuritynumber');
      var subsidiary = currentRecord.getValue('subsidiary');

      //Cuando esta vacio no realiza validaciones
      if (!subsidiary || !number || !docType) {
        var labels = [];
        var ids = ['custentity_ns_doc_type_iden', 'subsidiary', 'socialsecuritynumber'];
        for (var i = 0; i < ids.length; i++) {
          labels.push("- " + currentRecord.getField(ids[i]).label);
        }
        alert(daoContext.get('message_error_validation_6') + "\n" + labels.join("\n"));
        return true;
      }

      //Cuando esta lleno inicia las validaciones
      if (!clientRequest.isLocationPeru(subsidiary).success) {
        alert(daoContext.get('message_error_validation_7'));
        return true;
      }

      if (!clientRequest.isFeatureNumberEnabled(subsidiary).success) {
        alert(daoContext.get('message_error_validation_5'));
        return true;
      }

      var document = new Document(docType, number);

      if (document.is('DNI')) {

        var dniValidation = document.validate('DNI');
        if (!dniValidation.status) {

          alert(daoContext.get(errorCodeMessages[dniValidation.error]) + " " + dniValidation.correct);
          clearFields(currentRecord, ['socialsecuritynumber', 'firstname', 'lastname']);
          return false;
        } else {

          var theNumberIsExist = document.isExist({
            clientRequest: clientRequest,
            subsidiary: subsidiary,
            field: 'socialsecuritynumber',
            record: 'employee',
            id: currentRecord.id
          });

          if (theNumberIsExist) {
            alert(daoContext.get('message_error_validation_4'));
            clearFields(currentRecord, ['socialsecuritynumber', 'firstname', 'lastname']);
            return false;
          }

          var response = clientRequest.ApiMigo.verDNI(number);
          if (!response.success) {
            if (!response.message) {
              alert(daoContext.get(errorCodeMessages['exist']));
            } else {
              console.log(response.message);
              if (typeof response.message == 'object') {
                alert(response.message.message);
              } else {
                alert(response.message);
              }

            }
            clearFields(currentRecord, ['socialsecuritynumber', 'firstname', 'lastname']);
            return false;
          } else {

            alert(daoContext.get('message_confirm_validation_1'));
            var nombres = response.nombres;
            var apellidos = response.apellidos;

            currentRecord.setValue('firstname', nombres);
            currentRecord.setValue('lastname', apellidos);
            setCacheTaxNumber(number);
          }

        }

      } else {
        alert(daoContext.get('message_error_validation_8'));
      }
      return true;
    }

    function getTaxNumberField() {
      var taxNumberId = 'vatregnumber';
      if (runtime.isFeatureInEffect('tax_overhauling')) {
        taxNumberId = 'custpage_nf_taxnumber';
      }
      return taxNumberId;
    }

    function getTypePerson(taxNumberId) {
      console.log('taxNumberId'+taxNumberId)
      var taxnumber = taxNumberId.substr(0, 2)
      console.log('taxnumber'+taxnumber)
      var taxResp
      if(taxnumber == '10'){
        taxResp = 1
      }else if(taxnumber == '20'){
        taxResp = 2
      }
      console.log('taxResp',taxResp)
      return taxResp
    }
    
    function isSuiteTax() {
      return runtime.isFeatureInEffect('tax_overhauling');
    }

    function validateAndUpdateCustomerOrVendor(recordType, currentRecord) {

      init();

      var finalStatus = true;
      var taxNumberId = getTaxNumberField();

      console.log('taxNumberId', taxNumberId);

      var docType = currentRecord.getValue('custentity_ns_doc_type_iden');
      var number = currentRecord.getValue(taxNumberId);
      var subsidiary = currentRecord.getValue('subsidiary');

      if (!subsidiary || !number || !docType) {
        var labels = [];
        var ids = ['custentity_ns_doc_type_iden', 'subsidiary', taxNumberId];
        for (var i = 0; i < ids.length; i++) {
          if (currentRecord.getField(ids[i]).label)
            labels.push("- " + currentRecord.getField(ids[i]).label);
        }
        alert(daoContext.get('message_error_validation_6') + "\n" + labels.join("\n"));
        return true;
      }

      subsidiary = [subsidiary];

      var subsidiaryCount = currentRecord.getLineCount('submachine');
      for (var i = 0; i < subsidiaryCount; i++) {
        subsidiary.push(currentRecord.getSublistValue('submachine', 'subsidiary', i));
      }

      console.log('subsidiary', subsidiary);

      //Cuando esta lleno inicia las validaciones
      if (!clientRequest.isLocationPeru(subsidiary).success) {
        alert(daoContext.get('message_error_validation_7'));
        return true;
      }

      if (!clientRequest.isFeatureNumberEnabled(subsidiary).success) {
        alert(daoContext.get('message_error_validation_5'));
        return true;
      }

      var document = new Document(docType, number);

      var isDocument = false;

      if (document.is('DNI')) {
        isDocument = true;
        var dniValidation = document.validate('DNI');
        if (!dniValidation.status) {

          alert(daoContext.get(errorCodeMessages[dniValidation.error]) + " " + dniValidation.correct);
          clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname']);
          return false;
        } else {

          var theNumberIsExist = document.isExist({
            clientRequest: clientRequest,
            subsidiary: subsidiary,
            field: isSuiteTax() ? 'defaulttaxregtext' : 'vatregnumber',
            record: 'customer',
            id: currentRecord.id
          });

          if (theNumberIsExist) {
            alert(daoContext.get('message_error_validation_4'));
            clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname']);
            return false;
          }

          var response = clientRequest.ApiMigo.verDNI(number);
          if (!response.success) {
            if (!response.message) {
              alert(daoContext.get(errorCodeMessages['exist']));
            } else {
              alert(response.message);
            }
            clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname']);
            return false;
          } else {

            alert(daoContext.get('message_confirm_validation_1'));
            var nombres = response.nombres;
            var apellidos = response.apellidos;
            
            currentRecord.setValue('isperson', 'T', false);
            currentRecord.setValue('firstname', nombres);
            currentRecord.setValue('lastname', apellidos);
            currentRecord.setValue('companyname', apellidos + ", " + nombres);
            currentRecord.setValue('custentity_ns_type_person', 1);
            
            setCacheTaxNumber(number);

          }

        }

      }

      if (document.is('RUC')) {
        isDocument = true;
        var rucValidation = document.validate('RUC');
        if (!rucValidation.status) {

          alert(daoContext.get(errorCodeMessages[rucValidation.error]) + " " + rucValidation.correct);
          clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname',
            'custentity_ns_agen_reten', 'custentity_ns_agent_percepc', 'custentity_ns_buen_contri']);
          return false;
        } else {
          var theNumberIsExist = document.isExist({
            clientRequest: clientRequest,
            subsidiary: subsidiary,
            field: isSuiteTax() ? 'defaulttaxregtext' : 'vatregnumber',
            record: recordType,
            id: currentRecord.id
          });
          if (theNumberIsExist) {
            alert(daoContext.get('message_error_validation_4'));
            clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname',
              'custentity_ns_agen_reten', 'custentity_ns_agent_percepc', 'custentity_ns_buen_contri']);
            return false;
          } else {
            var response = clientRequest.ApiMigo.verRUC(number);
            if (!response.success) {
              if (!response.message) {
                alert(daoContext.get(errorCodeMessages['exist']));
              } else {
                alert(response.message);
              }
              clearFields(currentRecord, [taxNumberId, 'firstname', 'lastname', 'companyname',
                'custentity_ns_agen_reten', 'custentity_ns_agent_percepc', 'custentity_ns_buen_contri']);
              return false;
            } else {
              console.log("response", response);
              var typeperson = getTypePerson(number);
              currentRecord.setValue('isperson', 'F', false);
              currentRecord.setValue('companyname', response.razonSocial);
              currentRecord.setValue('custentity_ns_agent_percepc', response.esAgentePercepcion);
              currentRecord.setValue('custentity_ns_agen_reten', response.esAgenteRetencion);
              currentRecord.setValue('custentity_ns_buen_contri', response.esBuenContribuyente);
              currentRecord.setValue('custentity_ns_status_contribuyente', response.estadoContribuyente);
              currentRecord.setValue('custentity_ns_cond_contribuyente', response.condicionDomicilio);
              currentRecord.setValue('custentity_ns_type_person', typeperson);
              var totalAddressLines = currentRecord.getLineCount('addressbook');

              if (totalAddressLines == 0) {

                /**********************************************************/
                if (response.address.ubigeo && response.address.ubigeo != '-') {

                  currentRecord.selectNewLine('addressbook');

                  var addressRecord = currentRecord.getCurrentSublistSubrecord('addressbook', 'addressbookaddress')

                  addressRecord.setValue('addr1', response.address.direccion ? response.address.direccion : '-');
                  addressRecord.setValue('city', response.address.provincia);
                  addressRecord.setValue('state', response.address.departamento);
                  //addressRecord.setValue('city', response.address.departamento);
                  //addressRecord.setValue('state', response.address.provincia);
                  addressRecord.setValue('addr3', response.address.distrito);

                  var addr2 = [];
                  if (response.address.lote != '-') { addr2.push(response.address.lote) }
                  if (response.address.manzana != '-') { addr2.push(response.address.manzana) }

                  addressRecord.setValue('addr2', addr2.join(", "));

                  if (response.address.ubigeo != '-')
                    addressRecord.setValue('custrecord_ns_pe_ubigeodir', response.address.ubigeo);

                  window.document.getElementById("addressbookaddress_helper_popup").click();
                  setTimeout(function () {
                    var popup = window.document.getElementById('childdrecord_frame');
                    popup.addEventListener("load", function () {
                      setTimeout(function () {
                        popup.contentWindow.saveAddressDetails();
                        currentRecord.commitLine('addressbook');
                        currentRecord.selectNewLine('addressbook');
                        setCacheTaxNumber(number);
                        setTimeout(function () { alert(daoContext.get('message_confirm_validation_1')); }, 1000)
                      }, 1000)

                    });
                  }, 100);

                } else {
                  alert(daoContext.get('message_confirm_validation_1'));
                }
                /***********************************************************/
              } else {
                alert(daoContext.get('message_confirm_validation_1'));
              }
            }
          }
        }
      }

      if (!isDocument) {
        alert(daoContext.get('message_error_validation_8'));
      } else {

        if (isSuiteTax()) {

          var taxNumberId = currentRecord.getValue('defaulttaxreg');

          console.log('taxNumberid', taxNumberId);

          if (taxNumberId) {
            var taxNumberLines = currentRecord.getLineCount('taxregistration');
            for (var i = 0; i < taxNumberLines; i++) {
              var currentTaxNumberId = currentRecord.getSublistValue('taxregistration', 'id', i);
              if (currentTaxNumberId == taxNumberId) {
                currentRecord.selectLine('taxregistration', i);
                currentRecord.setCurrentSublistValue('taxregistration', 'taxregistrationnumber', number);
                currentRecord.commitLine('taxregistration');
                break;
              }
            }
          } else {

            currentRecord.selectNewLine('taxregistration');
            currentRecord.setCurrentSublistValue('taxregistration', 'nexuscountry', 'PE');
            currentRecord.setCurrentSublistValue('taxregistration', 'taxregistrationnumber', number);
            currentRecord.commitLine('taxregistration');
            setTimeout(function () {
              taxregistration_machine.doAddEdit();
              setTimeout(function () {
                currentRecord.setValue('defaulttaxreg', '-1');
              }, 1000);
            }, 500);

          }

        }
      }

      return true;
    }

    return {
      validateAndUpdateEmploye: validateAndUpdateEmploye,
      validateAndUpdateCustomer: function (currentRecord) {
        return validateAndUpdateCustomerOrVendor('customer', currentRecord);
      },
      validateAndUpdateVendor: function (currentRecord) {
        return validateAndUpdateCustomerOrVendor('vendor', currentRecord);
      },
    }


  });
