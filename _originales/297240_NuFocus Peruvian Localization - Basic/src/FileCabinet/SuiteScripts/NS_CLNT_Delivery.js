/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['./Validates_Librarys/NS_Library_Validate_License', 'N/ui/message', 
        'N/log','./NS.Automatizacion.Entidades/lib/wrap/NS_Library_LegalDocument',
        './NS.Automatizacion.Entidades/lib/ui/NS_Library_DAO'],

    function (validateLicense, message, log, Document,DAO) {
        var daoContext
        /**
         * Function to be executed after page is initialized.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
         *
         * @since 2015.2
         */
        function pageInit(scriptContext) {
           daoContext = DAO.open();
        }

        /**
         * Function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @since 2015.2
         */
        function fieldChanged(scriptContext) {
            var Record1a = scriptContext.currentRecord;
            var sublistFieldName = scriptContext.fieldId;
            if (sublistFieldName === 'custrecord_ns_pe_mod_transporte') {
                var modTransporte = Record1a.getValue('custrecord_ns_pe_mod_transporte');
                if (modTransporte == 1) {
                    Record1a.setValue('custrecord_ns_pe_entidad_auto', 6);
                } else if (modTransporte == 2) {
                    Record1a.setValue('custrecord_ns_pe_entidad_auto', '');
                    Record1a.setValue('custrecord_ns_pe_cod_aut_trans', '');
                }
            }
        }

        /**
         * Validation function to be executed when record is saved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @returns {boolean} Return true if record is valid
         *
         * @since 2015.2
         */
        function saveRecord(scriptContext) {
            var errorCodeMessages = {
              'size': 'message_error_validation_1',
              'format': 'message_error_validation_2',
              'exist': 'message_error_validation_3',
            }
            
            var currentRecord = scriptContext.currentRecord
            var document = currentRecord.getValue('custrecord_ns_driv_doctype')
            var Modalidad = currentRecord.getValue('custrecord_ns_pe_mod_transporte')
            var number = currentRecord.getValue('custrecord_ns_pe_ruc_vendor')
            var documentValidate = new Document('RUC', number);
            var rucValidation = documentValidate.validate('RUC');
            console.log('rucValidation',rucValidation)
            if(number != ''){
              if(!rucValidation.status){
                console.log('rucValidation.correct',rucValidation.correct)
                if(rucValidation.correct != 'undefined'){
                  window.alert(daoContext.get(errorCodeMessages[rucValidation.error]) + " " + rucValidation.correct);
                  return false
                }else{
                  window.alert(daoContext.get(errorCodeMessages[rucValidation.error]));
                  return false
                }
              }
            } 
            if (Modalidad == 2) {
                var driverdocument = currentRecord.getValue('custrecord_ns_driv_docnumber')
                var respuesta = validateLicense.RunValidator(document, driverdocument);
                if (!respuesta.response) {
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: respuesta.message,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false
                }
                var licencia = currentRecord.getValue('custrecord_ns_licencia')
                var respuesta2 = validateLicense.validarDocumentDriver(licencia);
                if (!respuesta2.response) {
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: respuesta2.message,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false
                }
                var plate = currentRecord.getValue('custrecord_ns_pe_placa');
                var respuestaPlaca = validateLicense.validarPlateDriver(plate);
                if (!respuestaPlaca.response) {
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: respuestaPlaca.message,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false
                }
            }
            else {
                var registro = currentRecord.getValue('custrecord_ns_pe_num_mtc');
                var respuestaRegistro = validateLicense.validarRegistroMtc(registro);
                if (!respuestaRegistro.response) {
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: respuestaRegistro.message,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false
                }
            }

            if(Modalidad == 1){
                var company = ''
                var mtc = ''
                var ruc = ''
                if(currentRecord.getValue('custrecord_ns_pe_company_name') == ''){
                    company = 'NS COMPANY NAME'
                }
                if(currentRecord.getValue('custrecord_ns_pe_num_mtc') == ''){
                    mtc = ', NS REGISTRO MTC'
                }
                if(currentRecord.getValue('custrecord_ns_pe_ruc_vendor') == ''){
                    ruc = ', NS RUC VENDOR'
                }
                if(currentRecord.getValue('custrecord_ns_pe_company_name') == '' ||
                   currentRecord.getValue('custrecord_ns_pe_num_mtc') == '' || 
                   currentRecord.getValue('custrecord_ns_pe_ruc_vendor') == ''){
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: "Introduzca valores para: "+company+mtc+ruc,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false;
                }
            }
            if(Modalidad == 2){
                var company = ''
                var mtc = ''
                if(currentRecord.getValue('custrecord_ns_pe_nombre') == ''){
                    company = 'NS NOMBRE CONDUCTOR'
                }
                if(currentRecord.getValue('custrecord_ns_driv_lastname') == ''){
                    mtc = ', NS APELLIDO CONDUCTOR'
                }
                if(currentRecord.getValue('custrecord_ns_pe_nombre') == '' ||
                   currentRecord.getValue('custrecord_ns_driv_lastname') == ''){
                    var myMsg = message.create({
                        title: "Aviso!",
                        message: "Introduzca valores para: "+company+mtc,
                        type: message.Type.ERROR
                    });
                    myMsg.show({
                        duration: 5000 // will disappear after 5s
                    });
                    return false;
                }
            }

            return true

        }

        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        };

    });
