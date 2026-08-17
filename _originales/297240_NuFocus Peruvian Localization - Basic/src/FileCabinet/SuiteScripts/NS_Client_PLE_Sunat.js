/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(["N/record", "N/search", "N/log", "N/runtime"],

    function (record, search, log, runtime) {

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
            var Record1a = scriptContext.currentRecord;
            Record1a.getField('field_boletas_venta').isDisplay = false;
            Record1a.getField('field_rrhh').isDisplay = false;
            Record1a.getField('field_incluir_ventas').isDisplay = false;
            Record1a.getField('field_incluir_columnas_caja_bcos').isDisplay = false;
            Record1a.getField('field_sire_rce').isDisplay = false;
            Record1a.getField('field_sire_rvie').isDisplay = false;
            Record1a.getField('field_diario_sire').isDisplay = false;
            Record1a.getField('field_vendor').isDisplay = false;
            Record1a.getField('field_activityandservice').isDisplay = false;
            if (Record1a.getField('field_accounting_book') != null)
                Record1a.getField('field_accounting_book').isDisplay = false;

            return true;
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
            //var rec=currentRecord.get();
            var Record1a = scriptContext.currentRecord;
            var sublistName = scriptContext.sublistId;
            var sublistFieldName = scriptContext.fieldId;
            var line = scriptContext.line;

            console.log(sublistName + '-' + sublistFieldName + '-' + line);
            if (sublistFieldName == 'field_accounting_book') {
                console.log(Record1a.getValue('field_accounting_book'));
            }
            if (sublistFieldName == 'field_reporte') {
                console.log(Record1a.getValue('field_reporte'));

                if (Record1a.getValue('field_reporte') == 5) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = false;
                    Record1a.getField('field_ano').isDisplay = true;
                }



                var reportesAnuales = ["11", "12", "13", "14", "15", "16", "17", "28", "29", "31", "45", "49", "52", "51"];
                if (reportesAnuales.indexOf(Record1a.getValue('field_reporte')) > -1) {
                    //if (Record1a.getValue('field_reporte') == 11 || Record1a.getValue('field_reporte') == 12 || Record1a.getValue('field_reporte') == 13 || Record1a.getValue('field_reporte') == 14 || Record1a.getValue('field_reporte') == 28 || Record1a.getValue('field_reporte') == 29) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                    console.log('Reporte Anual');
                }

                if (Record1a.getValue('field_reporte') == 7 || Record1a.getValue('field_reporte') == 27) {
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = false;
                    Record1a.getField('field_ano').isDisplay = false;
                }

                var otrosReportes = ["5", "7", "11", "12", "13", "14", "15", "16", "17", "27", "28", "29", "31"]
                if (otrosReportes.indexOf(Record1a.getValue('field_reporte')) == -1) {
                    //if (Record1a.getValue('field_reporte') != 5 && Record1a.getValue('field_reporte') != 7 && Record1a.getValue('field_reporte') != 11 && Record1a.getValue('field_reporte') != 12 &&
                    //Record1a.getValue('field_reporte') != 13 && Record1a.getValue('field_reporte') != 14 && Record1a.getValue('field_reporte') != 27 && Record1a.getValue('field_reporte') != 28 && Record1a.getValue('field_reporte') != 29) {
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    // Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 2 || Record1a.getValue('field_reporte') == 34) {
                    //Record1a.getField('field_boletas_rrhh').isDisplay = true;
                    Record1a.getField('field_boletas_venta').isDisplay = true;
                    Record1a.getField('field_rrhh').isDisplay = true;
                } else {
                    //Record1a.getField('field_boletas_rrhh').isDisplay = false;
                    Record1a.getField('field_boletas_venta').isDisplay = false;
                    Record1a.getField('field_rrhh').isDisplay = false;
                }

                if (Record1a.getValue('field_reporte') == 1 || Record1a.getValue('field_reporte') == 10 || Record1a.getValue('field_reporte') == 35) {
                    Record1a.getField('field_incluir_ventas').isDisplay = true;
                } else {
                    Record1a.getField('field_incluir_ventas').isDisplay = false;
                }

                if (Record1a.getValue('field_reporte') == 1) {
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 2) {
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 6 || Record1a.getValue('field_reporte') == 30) {
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 3) {
                    Record1a.getField('field_incluir_columnas_caja_bcos').isDisplay = true;
                    Record1a.getField('field_diario_sire').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                } else {
                    Record1a.getField('field_incluir_columnas_caja_bcos').isDisplay = false;
                }

                //SIRE
                //RCE
                if (Record1a.getValue('field_reporte') == 34) {
                    Record1a.getField('field_sire_rce').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                } else {
                    Record1a.getField('field_sire_rce').isDisplay = false;
                }

                //RVIE
                if (Record1a.getValue('field_reporte') == 35) {
                    Record1a.getField('field_sire_rvie').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                } else {
                    Record1a.getField('field_sire_rvie').isDisplay = false;
                }

                if (Record1a.getValue('field_reporte') == 20) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }


                if (Record1a.getValue('field_reporte') == 21) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 18) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 19) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 36) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 37) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 38) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 39) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 24) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 22) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 23) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 40) {
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 41) {
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 42) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 43) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 44) {
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 4 || Record1a.getValue('field_reporte') == 5 || Record1a.getValue('field_reporte') == 7 || Record1a.getValue('field_reporte') == 6 ||
                    Record1a.getValue('field_reporte') == 8 || Record1a.getValue('field_reporte') == 9 || Record1a.getValue('field_reporte') == 10 || Record1a.getValue('field_reporte') == 25 || Record1a.getValue('field_reporte') == 26 || Record1a.getValue('field_reporte') == 32 || Record1a.getValue('field_reporte') == 33) {
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }

                if (Record1a.getValue('field_reporte') == 45) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 46) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 47) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    //Record1a.getField('field_accounting_book').isDisplay = true;
                }
                if (Record1a.getValue('field_reporte') == 48) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    //Record1a.getField('field_accounting_book').isDisplay = false;
                }
                if (Record1a.getValue('field_reporte') == 49) {
                    // Record1a.getField('field_acc_period').isDisplay = false;
                    // Record1a.getField('field_format').isDisplay = true;
                    // Record1a.getField('field_ano').isDisplay = true;
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = false;
                }
                /*if (Record1a.getValue('field_reporte') == 50) { // SE COMENTA PORQUE ESTE REPORTE NO EXISTE
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    //Record1a.getField('field_accounting_book').isDisplay = true;
                }*/
                if (Record1a.getValue('field_reporte') == 50) { // REPORTE PDT 0697 PERCEPCIONES
                    // Record1a.getField('field_acc_period').isDisplay = false;
                    // Record1a.getField('field_format').isDisplay = true;
                    // Record1a.getField('field_ano').isDisplay = true;
                    Record1a.getField('field_acc_period').isDisplay = true;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = false;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = false;
                }
                if (Record1a.getValue('field_reporte') == 51) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    Record1a.getField('field_vendor').isDisplay = true;
                    Record1a.getField('field_activityandservice').isDisplay = true;
                    Record1a.setValue({
                        fieldId: 'field_format',
                        value: 'PDF'
                    });
                    Record1a.getField('field_format').isDisabled = true;
                } else {
                    Record1a.setValue({
                        fieldId: 'field_format', 
                        value: 'TXT'
                    });
                    Record1a.getField('field_vendor').isDisplay = false;
                    Record1a.getField('field_format').isDisabled = false;
                    Record1a.getField('field_activityandservice').isDisplay = false;
                }
                if (Record1a.getValue('field_reporte') == 52) {
                    Record1a.getField('field_acc_period').isDisplay = false;
                    Record1a.getField('field_format').isDisplay = true;
                    Record1a.getField('field_ano').isDisplay = true;
                    if (Record1a.getField('field_accounting_book') != null)
                        Record1a.getField('field_accounting_book').isDisplay = false;
                }

            }
        }

        /**
         * Function to be executed when field is slaved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         *
         * @since 2015.2
         */
        function postSourcing(scriptContext) {

        }

        /**
         * Function to be executed after sublist is inserted, removed, or edited.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function sublistChanged(scriptContext) {
            return true;
        }

        /**
         * Function to be executed after line is selected.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function lineInit(context) {


        }

        /**
         * Validation function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @returns {boolean} Return true if field is valid
         *
         * @since 2015.2
         */
        function validateField(scriptContext) {

            return true;
        }

        /**
         * Validation function to be executed when sublist line is committed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateLine(scriptContext) {


        }

        /**
         * Validation function to be executed when sublist line is inserted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateInsert(scriptContext) {

            return true;
        }

        /**
         * Validation function to be executed when record is deleted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateDelete(scriptContext) {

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
            //VALIDAR EMISIÓN PARA REPORTEACTIVOS FIJOS (MÓDULO EXISTE)
            var Record1a = scriptContext.currentRecord;
            if (Record1a.getValue('field_reporte') == 37) {
                console.log('reporte 37')
                //validar si el modulo de activos fijos se encuentra instalado
                //la validación se realizará por el id de un search asociado al bundle (customsearch_ns_pe_ac_fijos_7_1)

                var searchId = 'customsearch_ns_pe_ac_fijos_7_1';

                // Verificar si el bundleIdParam tiene búsquedas asociadas
                var bundleExiste = tieneBusquedasAsociadas(searchId);
                if (!bundleExiste) {
                    alert('El paquete de activos fijos no se encuentra instalado');
                    return false;
                }


                // Mostrar un mensaje visual con el resultado
                // mostrarMensaje(bundleId, bundleExiste);
                //alert('Boton Generar Reporte');
            }

            if (Record1a.getValue('field_reporte') == 44 || Record1a.getValue('field_reporte') == 45 || Record1a.getValue('field_reporte') == 48 || Record1a.getValue('field_reporte') == 22) {
                var subsidiaryId = Record1a.getValue('field_subsidiary');
                console.log('procesando - subsidiaria: ' + subsidiaryId);

                var bundleExiste = idCatalogVacio(subsidiaryId);
                console.log('valor' + bundleExiste);
                if (bundleExiste < 0) {
                    alert('Debe configurar el catálogo del rubro financiero para la Subsidiaria');
                    return false;
                }
            }

            return true;

        }

        function idCatalogVacio(subsidiaryId) {
            var idCatalogValue = null;
            var subsidiaryRecord = {
                taxidnum: "",
                name: "",
                legalname: "",
                idCatalog: "",
            };

            var subLookup = search.lookupFields({
                type: search.Type.SUBSIDIARY,
                id: subsidiaryId,
                columns: [
                    "taxidnum",
                    "name",
                    "legalname",
                    "custrecord_ns_ple_anx22_catalogo_ef",
                ],
            });

            subsidiaryRecord.taxidnum = subLookup.taxidnum;
            subsidiaryRecord.name = subLookup.name;
            subsidiaryRecord.legalname = subLookup.legalname;

            if (subLookup.custrecord_ns_ple_anx22_catalogo_ef && subLookup.custrecord_ns_ple_anx22_catalogo_ef.length > 0) {
                subsidiaryRecord.idCatalog = subLookup.custrecord_ns_ple_anx22_catalogo_ef;
                idCatalogValue = subsidiaryRecord.idCatalog[0].value;
                console.log('valorCatalogo ' + idCatalogValue);
            } else {
                console.log('No se encontró idCatalog para la subsidiaria.');
            }

            // Evaluar si el idCatalogValue es null o undefined
            if (!idCatalogValue) {
                return -1;
            } else {
                return idCatalogValue;
            }
        }

        function tieneBusquedasAsociadas(searchId) {
            try {
                // Crear una búsqueda para encontrar registros de búsqueda (search) que tengan el bundle asociado
                var searchResults = search.create({
                    type: 'savedsearch',
                    filters: [
                        ['id', 'is', searchId],
                    ],
                    columns: ['internalid']
                }).run().getRange({ start: 0, end: 1 });

                // Si se encuentra al menos una búsqueda, el bundle tiene búsquedas asociadas
                return searchResults.length > 0;
            } catch (e) {
                // Si ocurre un error, asumimos que no hay búsquedas asociadas al bundle
                log.debug('error', e.message);
                return false;
            }
        }
        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
            //postSourcing: postSourcing,
            //sublistChanged: sublistChanged,
            //lineInit: lineInit,
            //validateField: validateField,
            //validateLine: validateLine,
            //validateInsert: validateInsert,
            //validateDelete: validateDelete,
            saveRecord: saveRecord,
        };

    });