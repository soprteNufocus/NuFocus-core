/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define([
    'N',
    './lib/NF_Library_ManageEntities',
    './lib/NF_Library_RequestSunatWebService',

],

    (
        N,
        ManageEntities,
        WebServiceSunat
    ) => {

        const { log, runtime, search, format, email, render, file } = N;

        const __getInput = () => {

            let scriptContext = runtime.getCurrentScript();

            let user = scriptContext.getParameter('custscript_nf_ent_sunat_user');

            let subsidiary = scriptContext.getParameter('custscript_nf_ent_sunat_subsi');

            let type = scriptContext.getParameter('custscript_nf_ent_sunat_type');

            let notityTo = scriptContext.getParameter('custscript_nf_ent_sunat_nofity').split(',');

            let language = scriptContext.getParameter('custscript_nf_ent_sunat_language');


            return {
                user, subsidiary, type, notityTo, language
            }


        }


        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */

        const getInputData = (context) => {

            let input = __getInput();

            let entities = [];

            if (!context.type) {

                let customers = ManageEntities.getEntities({
                    subsidiary: input.subsidiary,
                    type: 'customer'
                })

                let vendors = ManageEntities.getEntities({
                    subsidiary: input.subsidiary,
                    type: 'vendor'
                })

                entities = customers.concat(vendors);

            } else {

                entities = ManageEntities.getEntities({
                    subsidiary: input.subsidiary,
                    type: input.type
                })

            }

            let results = [];

            while (entities.length > 0) {

                let current = entities.slice(0, 50);

                entities = entities.slice(50, entities.length);

                results.push(current);
            }

            return results;

        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        const map = (context) => {

            let nextStep = {
                correct: 0,
                neutro: 0,
                failed: 0
            };

            try {

                let entities = JSON.parse(context.value);

                log.debug('Entities', entities.length);

                let rucs = [];
                entities.forEach(entity => {

                    if (entity.taxNumber) {
                        rucs.push(entity.taxNumber);
                    }
                });

                let sunatInformation = new WebServiceSunat(rucs);

                entities.forEach(entity => {
                    try {
                        if (entity.taxNumber) {

                            log.debug(entity.id, sunatInformation.get(entity.taxNumber))

                            ManageEntities.updateEntity({
                                main: {
                                    id: entity.id,
                                    type: entity.type
                                },
                                details: sunatInformation.get(entity.taxNumber)
                            })
                            nextStep.correct++;
                        } else {
                            nextStep.neutro++;
                        }
                    } catch (err) {
                        nextStep.failed++;
                    }
                });

            }
            catch (err) {
                log.error('Err', err)
            }

            context.write({
                key: context.key,
                value: nextStep
            })

        }

        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (context) => {

            let correct = 0;
            let failed = 0;
            let neutro = 0;

            context.output.iterator().each((key, value) => {

                let current = typeof value == 'string' ? JSON.parse(value) : value;

                correct = correct + Number(current.correct);
                neutro = neutro + Number(current.neutro);
                failed = failed + Number(current.failed);

                return true;
            });

            if (correct + failed + neutro == 0) return

            log.debug('Summary Information', `${correct} | ${neutro} | ${failed}`)

            let subsidiary = __getInput().subsidiary;

            let type = __getInput().type;

            let user = __getInput().user;

            let notityTo = __getInput().notityTo;

            let language = __getInput().language;

            let subsidiaryName = search.lookupFields({
                type: 'subsidiary',
                id: subsidiary,
                columns: 'name'
            }).name

            let fileName = 'EN_NotifyEmail.html';

            if (language == 'es') {
                fileName = 'ES_NotifyEmail.html';
            }

            let templateContent = file.load('./lib/template/' + fileName).getContents();

            let startDate = context.dateCreated;
            let endDate = new Date();

            let nsStartDate = format.format({ type: format.Type.DATETIME, value: startDate });

            let nsEndDate = format.format({ type: format.Type.DATETIME, value: endDate });

            let time = ((endDate.getTime() - startDate.getTime()) / (1000 * 60)).toFixed(2);

            let renderer = render.create();


            renderer.templateContent = '<#assign input = input.data?eval>' + templateContent;

            renderer.addCustomDataSource({
                alias: 'input',
                format: render.DataSource.OBJECT,
                data: {
                    data: JSON.stringify({
                        subsidiary: subsidiaryName,
                        range: `${nsStartDate} - ${nsEndDate} (${time}m)`,
                        type: type,
                        correct: correct,
                        failed: failed,
                        neutro: neutro
                    })
                }
            });

            let bodyHtml = renderer.renderAsString();

            email.send({
                author: user,
                body: bodyHtml,
                recipients: notityTo,
                subject: language == 'es' ? 'Resumen de Actualización de Entidades' : 'Entity Update Summary'
            });

        }

        return {
            getInputData,
            map,
            summarize
        }

    });
